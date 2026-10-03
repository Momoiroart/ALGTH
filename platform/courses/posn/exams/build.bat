@echo off
rem Compiles and runs each POSN exam with Microsoft C (cl.exe), then records the evidence that
rem scripts/trace-build.ts turns into src/traces/<id>.trace.json. Windows only; CI never runs this.
rem Usage: exams\build.bat [id ...]      (default: every exam listed in EXAMS below)
rem Per id it writes, next to this file:
rem   <id>.out                  stdout of the clean program      (the true answer)
rem   <id>.trace.out            stdout of the instrumented twin  (must equal <id>.out byte for byte)
rem   <id>.events               the twin's step log (stderr)     (one line per executed step)
rem   <id>.log, <id>.trace.log  compiler messages                (must hold the file name only: no warnings)
rem   <id>.paper.log            compile-only check of the code exactly as printed on the paper
rem   <id>.paper-fixed.log      E18, only with <id>.paper-fixed.txt: the same check of the printed code with its declared
rem                             misprints (<id>.misprint) fixed
rem Binaries and objects go to exams\build\ (git-ignored).
setlocal
set "EXAMS=posn-2560-q1 posn-2560-q2 posn-2560-q3 posn-2560-q9 posn-2560-q4 posn-2562-q2 posn-2562-q8 posn-2567m-q1 posn-2567m-q7 posn-2564-q2 posn-2564-q6 posn-2564-q7 posn-2564-q1 posn-2565-q1 posn-2565-q2 posn-2565-q9 posn-2566m-q7 posn-2566m-q6 posn-2566m-q5 posn-2563-q2 posn-2563-q3 posn-2566e-q6 posn-2566m-q4 posn-2567m-q6 posn-2567m-q3 posn-2567m-q4 posn-2566m-q3 posn-2564-q3 posn-2564-q4 posn-2565-q3 posn-2561-q5 posn-2566m-q2 posn-2567m-q9 posn-2567m-q5 posn-2566m-q1 posn-2567m-q8 posn-2562-q3"
set "PATH=C:\Program Files (x86)\Microsoft Visual Studio\Installer;C:\Windows\System32;C:\Windows;%PATH%"
where cl >nul 2>nul || call "C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\VC\Auxiliary\Build\vcvars64.bat" >nul
where cl >nul 2>nul || (echo cl.exe not found & exit /b 1)
cd /d "%~dp0"
if not exist build mkdir build
if not "%~1"=="" set "EXAMS=%*"
for %%f in (%EXAMS%) do (
  cl /nologo /TC /W3 /Od %%f.c /Fo:build\ /Fe:build\%%f.exe > %%f.log 2>&1 || (type %%f.log & echo COMPILE FAILED %%f & exit /b 1)
  build\%%f.exe > %%f.out
  cl /nologo /TC /W3 /Od %%f.trace.c /Fo:build\ /Fe:build\%%f.trace.exe > %%f.trace.log 2>&1 || (type %%f.trace.log & echo COMPILE FAILED %%f.trace & exit /b 1)
  build\%%f.trace.exe > %%f.trace.out 2> %%f.events
  copy /y %%f.display.txt build\%%f.paper.c >nul
  cl /nologo /c /TC /W3 build\%%f.paper.c /Fo:build\ > %%f.paper.log 2>&1
  if exist %%f.paper-fixed.txt copy /y %%f.paper-fixed.txt build\%%f.paper-fixed.c >nul
  if exist %%f.paper-fixed.txt cl /nologo /c /TC /W3 build\%%f.paper-fixed.c /Fo:build\ > %%f.paper-fixed.log 2>&1
)
cl 2>&1 | findstr /i "version" > compiler-version.txt
echo BUILT %EXAMS%
