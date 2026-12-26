# Shows a study reminder. Clicking it opens the app once app-url.txt holds the address.
param([string]$Kind='main')
$title='Study: 20 minutes'; $body='Start small. Open the app and press Start timer.'
if($Kind -eq 'last'){ $title='Last call for today'; $body='Not logged yet? 20 minutes still counts. Already done? Ignore this.' }
$file=Join-Path (Split-Path $PSScriptRoot) 'app-url.txt'
$launch=''
if(Test-Path $file){ $u=(Get-Content $file -TotalCount 1).Trim(); if($u -match '^https://'){ $e=[Security.SecurityElement]::Escape($u); $launch=" activationType=`"protocol`" launch=`"$e`"" } }
[void][Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]
[void][Windows.Data.Xml.Dom.XmlDocument,Windows.Data.Xml.Dom.XmlDocument,ContentType=WindowsRuntime]
$x=New-Object Windows.Data.Xml.Dom.XmlDocument
$x.LoadXml("<toast scenario=`"reminder`"$launch><visual><binding template=`"ToastGeneric`"><text>$title</text><text>$body</text></binding></visual><actions><action content=`"OK`" activationType=`"system`" arguments=`"dismiss`"/></actions></toast>")
$t=New-Object Windows.UI.Notifications.ToastNotification $x
$t.Tag='study'
$id='{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($id).Show($t)
Start-Sleep -Seconds 2
