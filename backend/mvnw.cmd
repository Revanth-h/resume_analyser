@echo off
rem Maven Wrapper launcher. %~dp0 is the directory containing this script.
for %%I in ("%~dp0.") do set "MAVEN_PROJECTBASEDIR=%%~fI"
java -classpath "%MAVEN_PROJECTBASEDIR%\.mvn\wrapper\maven-wrapper.jar" "-Dmaven.multiModuleProjectDirectory=%MAVEN_PROJECTBASEDIR%" org.apache.maven.wrapper.MavenWrapperMain %*
