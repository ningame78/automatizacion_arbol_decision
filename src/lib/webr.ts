import { WebR } from 'webr';

let webRInstance: WebR | null = null;

export async function getWebR() {
  if (!webRInstance) {
    webRInstance = new WebR();
    await webRInstance.init();
    console.log('WebR Initialized');
  }
  return webRInstance;
}

export async function installRPackages(webR: WebR, packages: string[]) {
  for (const pkg of packages) {
    console.log(`Installing R package: ${pkg}`);
    await webR.installPackages([pkg]);
  }
}

export const INITIAL_R_SCRIPT = `
library(rpart)
library(rpart.plot)
library(party)
library(caret)
library(ggplot2)

clean_data <- function(df) {
  # Clean column names
  colnames(df) <- make.names(colnames(df))
  
  # Process each column
  df[] <- lapply(df, function(x) {
    if(is.character(x) || is.factor(x)) {
      x <- as.character(x)
      # Clean encoding issues often found in Excel exports
      x <- iconv(x, from = "latin1", to = "ASCII//TRANSLIT")
      return(as.factor(x))
    }
    return(x)
  })
  
  # Remove index columns (common in Excel/Pandas exports)
  if (ncol(df) > 1 && colnames(df)[1] %in% c("X", "id", "ID", "V1")) {
    df <- df[, -1]
  }
  
  # Basic cleaning: remove full NA rows/cols
  df <- df[rowSums(is.na(df)) != ncol(df), ]
  df <- na.omit(df)
  
  return(df)
}

# Advanced CSV Loader with delimiter detection (Excel/English/Spanish)
smart_load <- function(file_path) {
  # Try semicolon first (Excel Spanish default)
  df <- tryCatch({
    read.csv(file_path, header = TRUE, sep = ";", dec = ",", stringsAsFactors = FALSE)
  }, error = function(e) return(NULL))
  
  # If it failed or only got 1 column (likely wrong delimiter), try standard comma
  if (is.null(df) || ncol(df) <= 1) {
    df <- read.csv(file_path, header = TRUE, sep = ",", dec = ".", stringsAsFactors = FALSE)
  }
  
  # One last try with auto detection if needed (simplest check)
  if (ncol(df) <= 1) {
     line <- readLines(file_path, n = 1)
     if (grepl(";", line)) sep <- ";" else sep <- ","
     df <- read.csv(file_path, header = TRUE, sep = sep, stringsAsFactors = FALSE)
  }
  
  return(df)
}

# Helper to capture plot as base64
capture_plot <- function(expr_text) {
  library(base64enc)
  library(ggplot2)
  tmp <- tempfile(fileext = ".png")
  
  # Ensure we have a clean device
  if (dev.cur() > 1) dev.off()
  
  png(tmp, width = 800, height = 600, res = 100)
  tryCatch({
    expr <- parse(text = expr_text)
    result <- eval(expr, envir = .GlobalEnv)
    # Critical: ggplot objects must be printed to be drawn in non-interactive sessions
    if (inherits(result, "ggplot")) {
      print(result)
    }
  }, error = function(e) {
    plot.new()
    text(0.5, 0.5, paste("R Error:", e$message), cex = 0.7, col = "red")
  })
  dev.off()
  
  if (!file.exists(tmp)) return(NULL)
  
  sz <- file.info(tmp)$size
  if (is.na(sz) || sz == 0) return(NULL)
  
  bin <- readBin(tmp, "raw", sz)
  base64 <- dataURI(bin, mime = "image/png")
  unlink(tmp)
  return(base64)
}

# Helper to get flat JS values
to_flat_js <- function(x) {
  if (is.list(x)) return(lapply(x, to_flat_js))
  return(as.vector(x))
}
`;
