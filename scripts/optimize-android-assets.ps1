param(
  [string]$TargetDir = "android\app\src\main\assets\public"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $TargetDir)) {
  Write-Error "Target directory not found: $TargetDir"
  exit 1
}

function Resize-ImageFile {
  param(
    [string]$Path,
    [int]$MaxDim,
    [int]$JpegQuality = 82
  )
  $ext = [System.IO.Path]::GetExtension($Path).ToLowerInvariant()
  $img = [System.Drawing.Image]::FromFile($Path)
  try {
    $origW = $img.Width
    $origH = $img.Height
    $scale = 1.0
    if ($origW -gt $MaxDim -or $origH -gt $MaxDim) {
      $scale = [Math]::Min($MaxDim / [double]$origW, $MaxDim / [double]$origH)
    }
    $newW = [Math]::Max(1, [int][Math]::Round($origW * $scale))
    $newH = [Math]::Max(1, [int][Math]::Round($origH * $scale))

    $bmp = New-Object System.Drawing.Bitmap($newW, $newH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $gfx = [System.Drawing.Graphics]::FromImage($bmp)
      try {
        $gfx.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $gfx.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $gfx.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $gfx.DrawImage($img, 0, 0, $newW, $newH)
      } finally {
        $gfx.Dispose()
      }

      $tmpPath = "$Path.opt_tmp"
      if ($ext -eq ".jpg" -or $ext -eq ".jpeg") {
        $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
        $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$JpegQuality)
        $bmp.Save($tmpPath, $codec, $encParams)
      } else {
        $bmp.Save($tmpPath, [System.Drawing.Imaging.ImageFormat]::Png)
      }
    } finally {
      $bmp.Dispose()
    }
  } finally {
    $img.Dispose()
  }

  $origLen = (Get-Item $Path).Length
  $newLen = (Get-Item $tmpPath).Length
  if ($newLen -lt $origLen) {
    Move-Item -Force $tmpPath $Path
  } else {
    Remove-Item -Force $tmpPath
  }
}

$beforeBytes = (Get-ChildItem -Recurse $TargetDir -File | Measure-Object Length -Sum).Sum

# 1. Remove completely unreferenced src/assets/images copy
$unusedSrcAssets = Join-Path $TargetDir "src\assets"
if (Test-Path $unusedSrcAssets) {
  Remove-Item -Recurse -Force $unusedSrcAssets
}

# 2. Prune unreferenced files in assets/aistudio and resize the 12 building/prop PNGs
$keepAiStudio = @(
  'kafe_22f4901e.png',
  'kampus_ab2e4c00.png',
  'klinik_24_jam_b8bbfda3.png',
  'kos_bu_retno_dc656cb2.png',
  'kos_mewah_bd7665ec.png',
  'masjid_jami_2d6ec07b.png',
  'taman_aa6b394e.png',
  'toko_serba_ada_f4b755bd.png',
  'warteg_9fd88e42.png',
  'prop_lampu_e3e13b31.png',
  'prop_motor_0ecfdc42.png',
  'prop_pohon_d18979b0.png',
  'bu_retno_3341d694.png',
  'dinda_a5cfe56f.png',
  'player_cowok_413e8056.png',
  'rendy_0e41419c.png'
)
$walksheetAiStudio = @(
  'bu_retno_3341d694.png',
  'dinda_a5cfe56f.png',
  'player_cowok_413e8056.png',
  'rendy_0e41419c.png'
)
$aiDir = Join-Path $TargetDir "assets\aistudio"
if (Test-Path $aiDir) {
  Get-ChildItem $aiDir -File | ForEach-Object {
    if ($keepAiStudio -notcontains $_.Name) {
      Remove-Item -Force $_.FullName
    } elseif ($walksheetAiStudio -contains $_.Name) {
      # Legacy 4x3 walksheets are sliced dynamically by cols/rows -> 1024px is super crisp
      Resize-ImageFile -Path $_.FullName -MaxDim 1024
    } else {
      Resize-ImageFile -Path $_.FullName -MaxDim 640
    }
  }
}

# 2b. Prune old unused map versions (only keep the 4 active maps)
$keepMaps = @('gang_kos_v3.jpg', 'area_kafe_v4.jpg', 'area_kampus_v2.jpg', 'area_kantor.jpg')
$mapsDir = Join-Path $TargetDir "assets\maps"
if (Test-Path $mapsDir) {
  Get-ChildItem $mapsDir -File | ForEach-Object {
    if ($keepMaps -notcontains $_.Name) {
      Remove-Item -Force $_.FullName
    }
  }
}

# 3. Resize oversized mini-game icon PNGs (displayed at 48-80px -> 256px is 3x Retina!)
$miniGameDir = Join-Path $TargetDir "assets\mini-game"
if (Test-Path $miniGameDir) {
  Get-ChildItem -Recurse $miniGameDir -File -Include *.png | ForEach-Object {
    Resize-ImageFile -Path $_.FullName -MaxDim 256
  }
}

# 4. Resize NPC portraits (displayed at 128-176px wide -> max 420px is 2.5x Retina!)
$portraitsDir = Join-Path $TargetDir "assets\characters\portraits"
if (Test-Path $portraitsDir) {
  Get-ChildItem -Recurse $portraitsDir -File -Include *.png | ForEach-Object {
    Resize-ImageFile -Path $_.FullName -MaxDim 420
  }
}

# 5. Resize Title logo (displayed at max 340px wide -> 800px is >2x Retina!)
$logoPath = Join-Path $TargetDir "assets\ui\logo-sak.png"
if (Test-Path $logoPath) {
  Resize-ImageFile -Path $logoPath -MaxDim 800
}

# 6. Re-encode map & interior JPGs at quality 80 (max 1024px)
foreach ($sub in @("assets\maps", "assets\interiors")) {
  $d = Join-Path $TargetDir $sub
  if (Test-Path $d) {
    Get-ChildItem -Recurse $d -File -Include *.jpg,*.jpeg | ForEach-Object {
      Resize-ImageFile -Path $_.FullName -MaxDim 1024 -JpegQuality 80
    }
  }
}

$afterBytes = (Get-ChildItem -Recurse $TargetDir -File | Measure-Object Length -Sum).Sum
Write-Output ("Optimized Android assets: {0:N2} MB -> {1:N2} MB" -f ($beforeBytes / 1MB), ($afterBytes / 1MB))
