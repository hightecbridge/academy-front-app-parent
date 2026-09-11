# Render Hi Academy launcher icons: large H, small i, Korean "아카데미" at the bottom.
# Hangul is built from code points so the script stays encoding-safe on Windows PowerShell.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$outDir = Split-Path -Parent $MyInvocation.MyCommand.Path
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Get-FontFamily {
  param([string[]]$Names)
  foreach ($name in $Names) {
    try {
      return New-Object System.Drawing.FontFamily $name
    } catch {
      continue
    }
  }
  return [System.Drawing.FontFamily]::GenericSansSerif
}

function New-TextPath {
  param(
    [string]$Text,
    [System.Drawing.FontFamily]$Family,
    [System.Drawing.FontStyle]$Style,
    [double]$EmSize
  )
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $sf = [System.Drawing.StringFormat]::GenericTypographic.Clone()
  $sf.Alignment = [System.Drawing.StringAlignment]::Near
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Near
  $sf.FormatFlags = [System.Drawing.StringFormatFlags]::NoWrap -bor [System.Drawing.StringFormatFlags]::MeasureTrailingSpaces
  $path.AddString(
    $Text,
    $Family,
    [int]$Style,
    [single]$EmSize,
    [System.Drawing.PointF]::new(0, 0),
    $sf
  )
  $sf.Dispose()
  return $path
}

function Move-Path {
  param(
    [System.Drawing.Drawing2D.GraphicsPath]$Path,
    [double]$Dx,
    [double]$Dy
  )
  $m = New-Object System.Drawing.Drawing2D.Matrix
  $m.Translate([single]$Dx, [single]$Dy)
  $Path.Transform($m)
  $m.Dispose()
}

function Add-PathOutline {
  param(
    [System.Drawing.Graphics]$Graphics,
    [System.Drawing.Drawing2D.GraphicsPath]$Path,
    [System.Drawing.Brush]$Brush,
    [double]$Width
  )
  if ($Width -le 0) { return }
  for ($i = 0; $i -lt 16; $i++) {
    $a = [Math]::PI * 2.0 * $i / 16.0
    $clone = $Path.Clone()
    Move-Path -Path $clone -Dx ([Math]::Cos($a) * $Width) -Dy ([Math]::Sin($a) * $Width)
    $Graphics.FillPath($Brush, $clone)
    $clone.Dispose()
  }
}

function Add-StringOutline {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$Text,
    [System.Drawing.Font]$Font,
    [System.Drawing.Brush]$Brush,
    [System.Drawing.StringFormat]$Format,
    [double]$X,
    [double]$Y,
    [double]$Width
  )
  if ($Width -le 0) { return }
  for ($i = 0; $i -lt 16; $i++) {
    $a = [Math]::PI * 2.0 * $i / 16.0
    $Graphics.DrawString(
      $Text,
      $Font,
      $Brush,
      [single]($X + [Math]::Cos($a) * $Width),
      [single]($Y + [Math]::Sin($a) * $Width),
      $Format
    )
  }
}

function New-HiAcademyIcon {
  param(
    [int]$Size,
    [bool]$Transparent,
    [bool]$ShowKorean,
    [double]$TopInset,
    [double]$SideInset,
    [double]$BottomInset,
    [string]$Path
  )

  $scaleUp = 2
  $render = $Size * $scaleUp
  $bmp = New-Object System.Drawing.Bitmap $render, $render, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
  $g.Clear([System.Drawing.Color]::Transparent)

  if (-not $Transparent) {
    $c1 = [System.Drawing.Color]::FromArgb(255, 91, 108, 255)  # #5B6CFF
    $c2 = [System.Drawing.Color]::FromArgb(255, 61, 74, 210)   # #3D4AD2
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
      [System.Drawing.Point]::new(0, 0),
      [System.Drawing.Point]::new($render, $render),
      $c1,
      $c2
    )
    $g.FillRectangle($brush, 0, 0, $render, $render)
    $brush.Dispose()
  }

  $latinFamily = Get-FontFamily @('Noto Sans KR Black', 'Segoe UI Black', 'Arial Black')
  $koreanFamily = Get-FontFamily @('Malgun Gothic', 'Noto Sans KR', 'Noto Sans KR Medium')
  $latinStyle = [System.Drawing.FontStyle]::Regular

  $hEm = $render * $(if ($ShowKorean) { 0.34 } else { 0.52 })
  $iEm = $hEm * 0.42
  $korEm = $render * 0.108
  $hiGap = $render * 0.028
  $korGap = $render * 0.078
  $koreanLabel = [string]::new([char[]]@(0xC544, 0xCE74, 0xB370, 0xBBF8)) # 아카데미

  $hPath = New-TextPath -Text 'H' -Family $latinFamily -Style $latinStyle -EmSize $hEm
  $iPath = New-TextPath -Text 'i' -Family $latinFamily -Style $latinStyle -EmSize $iEm
  $hBounds = $hPath.GetBounds()
  $iBounds = $iPath.GetBounds()

  $hBottom = $hBounds.Y + $hBounds.Height
  $iBottom = $iBounds.Y + $iBounds.Height
  Move-Path -Path $hPath -Dx (-$hBounds.X) -Dy (-$hBounds.Y)
  Move-Path -Path $iPath -Dx ($hBounds.Width + $hiGap - $iBounds.X) -Dy ($hBottom - $iBottom - $hBounds.Y)

  $hiPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $hiPath.FillMode = [System.Drawing.Drawing2D.FillMode]::Winding
  $hiPath.AddPath($hPath, $false)
  $hiPath.AddPath($iPath, $false)
  $hPath.Dispose()
  $iPath.Dispose()

  $korFont = $null
  $korFormat = $null
  $korSize = New-Object System.Drawing.SizeF 0, 0
  $korX = 0.0
  $korY = 0.0
  if ($ShowKorean) {
    $korFont = New-Object System.Drawing.Font $koreanFamily, ([single]$korEm), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $korFormat = [System.Drawing.StringFormat]::GenericTypographic.Clone()
    $korFormat.Alignment = [System.Drawing.StringAlignment]::Near
    $korFormat.LineAlignment = [System.Drawing.StringAlignment]::Near
    $korFormat.FormatFlags = [System.Drawing.StringFormatFlags]::NoWrap -bor [System.Drawing.StringFormatFlags]::MeasureTrailingSpaces
    $korSize = $g.MeasureString($koreanLabel, $korFont, [System.Drawing.PointF]::new(0, 0), $korFormat)
    $hiBounds = $hiPath.GetBounds()
    $korX = $hiBounds.X + ($hiBounds.Width - $korSize.Width) / 2.0
    $korY = $hiBounds.Y + $hiBounds.Height + $korGap
  }

  $hiBounds = $hiPath.GetBounds()
  $unionX = $hiBounds.X
  $unionY = $hiBounds.Y
  $unionR = $hiBounds.X + $hiBounds.Width
  $unionB = $hiBounds.Y + $hiBounds.Height
  if ($ShowKorean) {
    $unionX = [Math]::Min($unionX, $korX)
    $unionY = [Math]::Min($unionY, $korY)
    $unionR = [Math]::Max($unionR, $korX + $korSize.Width)
    $unionB = [Math]::Max($unionB, $korY + $korSize.Height)
  }
  $unionW = $unionR - $unionX
  $unionH = $unionB - $unionY
  $boxX = $render * $SideInset
  $boxY = $render * $TopInset
  $boxW = $render * (1.0 - 2.0 * $SideInset)
  $boxH = $render * (1.0 - $TopInset - $BottomInset)
  $fitScale = [Math]::Min($boxW / $unionW, $boxH / $unionH)
  $cx = $unionX + $unionW / 2.0
  $cy = $unionY + $unionH / 2.0
  $targetCx = $boxX + $boxW / 2.0
  $targetCy = $boxY + $boxH / 2.0
  $fit = New-Object System.Drawing.Drawing2D.Matrix
  $fit.Translate([single]$targetCx, [single]$targetCy)
  $fit.Scale([single]$fitScale, [single]$fitScale)
  $fit.Translate([single](-$cx), [single](-$cy))
  $hiPath.Transform($fit)
  if ($ShowKorean) {
    $pts = [System.Drawing.PointF[]]@([System.Drawing.PointF]::new([single]$korX, [single]$korY))
    $fit.TransformPoints($pts)
    $korX = $pts[0].X
    $korY = $pts[0].Y
    $fittedFont = New-Object System.Drawing.Font $koreanFamily, ([single]($korEm * $fitScale)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $korFont.Dispose()
    $korFont = $fittedFont
  }
  $fit.Dispose()

  $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $outlineBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 44, 52, 143))

  if (-not $Transparent) {
    Add-PathOutline -Graphics $g -Path $hiPath -Brush $outlineBrush -Width ($render * 0.010)
    if ($ShowKorean) {
      Add-StringOutline -Graphics $g -Text $koreanLabel -Font $korFont -Brush $outlineBrush -Format $korFormat -X $korX -Y $korY -Width ($render * 0.006)
    }
  }

  $g.FillPath($white, $hiPath)
  if ($ShowKorean) {
    $g.DrawString($koreanLabel, $korFont, $white, [single]$korX, [single]$korY, $korFormat)
  }

  $white.Dispose()
  $outlineBrush.Dispose()
  $hiPath.Dispose()
  if ($korFont) { $korFont.Dispose() }
  if ($korFormat) { $korFormat.Dispose() }
  $latinFamily.Dispose()
  $koreanFamily.Dispose()
  $g.Dispose()

  $outBmp = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $og = [System.Drawing.Graphics]::FromImage($outBmp)
  $og.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $og.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $og.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $og.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $og.Clear([System.Drawing.Color]::Transparent)
  $og.DrawImage($bmp, 0, 0, $Size, $Size)
  $og.Dispose()
  $bmp.Dispose()

  $outBmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $outBmp.Dispose()
}

New-HiAcademyIcon -Size 1024 -Transparent $false -ShowKorean $true -TopInset 0.20 -SideInset 0.16 -BottomInset 0.14 -Path (Join-Path $outDir 'icon.png')
New-HiAcademyIcon -Size 1024 -Transparent $false -ShowKorean $true -TopInset 0.26 -SideInset 0.22 -BottomInset 0.20 -Path (Join-Path $outDir 'adaptive-icon.png')
New-HiAcademyIcon -Size 96 -Transparent $true -ShowKorean $false -TopInset 0.16 -SideInset 0.12 -BottomInset 0.12 -Path (Join-Path $outDir 'notification-icon.png')

Write-Output "Wrote icons to $outDir"
