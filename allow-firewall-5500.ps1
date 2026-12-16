# SkillBridge - autoriser le port 5500 (à exécuter en PowerShell Administrateur)
# Clic droit PowerShell > Exécuter en tant qu'administrateur, puis:
#   Set-ExecutionPolicy -Scope Process Bypass -Force; & "C:\Users\PC\Desktop\hackathon\skillbridge\allow-firewall-5500.ps1"

$ruleName = "SkillBridge Dev 5500"
$existing = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
if (-not $existing) {
  New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5500 | Out-Null
  Write-Host "Règle firewall créée: $ruleName (TCP 5500)" -ForegroundColor Green
} else {
  Write-Host "Règle déjà présente: $ruleName" -ForegroundColor Yellow
}

# Optionnel: autoriser Node.js si besoin
$node = "C:\Program Files\nodejs\node.exe"
if (Test-Path $node) {
  $nodeRule = "Node.js SkillBridge"
  $existingNode = Get-NetFirewallRule -DisplayName $nodeRule -ErrorAction SilentlyContinue
  if (-not $existingNode) {
    New-NetFirewallRule -DisplayName $nodeRule -Direction Inbound -Action Allow -Program $node | Out-Null
    Write-Host "Règle firewall créée: $nodeRule" -ForegroundColor Green
  } else {
    Write-Host "Règle déjà présente: $nodeRule" -ForegroundColor Yellow
  }
}

Write-Host ""; Write-Host "Terminé. Connecte ton téléphone au même Wi-Fi puis ouvre:" -ForegroundColor Cyan
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.*' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -First 1 -ExpandProperty IPAddress)
Write-Host "http://$ip:5500/index.html" -ForegroundColor White
