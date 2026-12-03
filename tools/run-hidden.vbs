' Run a .bat with no console window. Usage: wscript run-hidden.vbs "C:\path\x.bat"
Set sh = CreateObject("WScript.Shell")
bat = WScript.Arguments(0)
sh.CurrentDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(bat)
sh.Run "cmd /c """ & bat & """", 0, False
