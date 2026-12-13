# Draws the toolbar icons: violet rounded square with a white camera.
# ASCII only on purpose: PowerShell 5.1 reads .ps1 without BOM as ANSI.

Add-Type -AssemblyName System.Drawing

$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$outDir = Join-Path $src "icons"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }

function New-RoundedPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

$master = New-Object System.Drawing.Bitmap 512, 512, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($master)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.Clear([System.Drawing.Color]::Transparent)

# Violet rounded square.
$bgPath = New-RoundedPath 0 0 512 512 118
$grad = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Rectangle 0, 0, 512, 512),
    [System.Drawing.Color]::FromArgb(255, 139, 109, 255),
    [System.Drawing.Color]::FromArgb(255, 106, 69, 240),
    90)
$g.FillPath($grad, $bgPath)

$white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
$violet = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 106, 69, 240))

# Viewfinder hump, then body.
$hump = New-RoundedPath 196 122 120 72 30
$g.FillPath($white, $hump)
$body = New-RoundedPath 96 172 320 198 52
$g.FillPath($white, $body)

# Lens: violet disk with a white ring.
$g.FillEllipse($violet, 192, 212, 128, 128)
$penRing = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 14
$g.DrawEllipse($penRing, 224, 244, 64, 64)
$penRing.Dispose()

# Flash.

$g.Dispose()

$sizes = @(16, 32, 48, 128)
foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $sg = [System.Drawing.Graphics]::FromImage($bmp)
    $sg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $sg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $sg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $sg.DrawImage($master, 0, 0, $size, $size)
    $sg.Dispose()
    $file = Join-Path $outDir ("frame-" + $size + ".png")
    $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output ("wrote " + $file + " " + (Get-Item $file).Length + " bytes")
}

$master.Dispose()
