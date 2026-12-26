# Sets the two daily laptop reminders. Run again to change the times:
#   powershell -ExecutionPolicy Bypass -File tools\install-reminders.ps1 -Main 20:00 -Last 22:30
# Remove them:  add -Remove
param([string]$Main='20:00',[string]$Last='22:30',[switch]$Remove)
$ErrorActionPreference='Stop'
foreach($n in 'Study reminder','Study last call'){ if(Get-ScheduledTask -TaskName $n -ErrorAction SilentlyContinue){ Unregister-ScheduledTask -TaskName $n -Confirm:$false } }
if($Remove){ 'Reminders removed.'; return }
$s=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
$who=New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive
foreach($r in @(@('Study reminder',$Main,'main'),@('Study last call',$Last,'last'))){
  $a=New-ScheduledTaskAction -Execute 'conhost.exe' -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$PSScriptRoot\remind.ps1`" -Kind $($r[2])"
  [void](Register-ScheduledTask -TaskName $r[0] -Action $a -Trigger (New-ScheduledTaskTrigger -Daily -At $r[1]) -Settings $s -Principal $who)
}
"Reminders set for $Main and $Last every day."
