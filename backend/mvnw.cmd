@REM ----------------------------------------------------------------------------
@REM Licensed to the Apache Software Foundation (ASF)
@REM Maven Wrapper startup batch script, version 3.2.0
@REM ----------------------------------------------------------------------------

@IF "%__MVNW_ARG0_NAME__%"=="" (SET __MVNW_ARG0_NAME__=%~nx0)
@SET __ MVNW_CMD__=
@SET __MVNW_ERROR__=
@SET __MVNW_SAVE_ERRORLEVEL__=
@SET __MVNW_SAVE_ERRORLEVEL__=%ERRORLEVEL%

@SET __MVNW_WRAPPER_JAR__=%~dp0.mvn\wrapper\maven-wrapper.jar

@IF NOT EXIST "%__MVNW_WRAPPER_JAR__%" (
  @ECHO Downloading Maven Wrapper...
  @SET MVNW_REPOURL=https://repo.maven.apache.org/maven2
  powershell -Command "Invoke-WebRequest -Uri '%MVNW_REPOURL%/org/apache/maven/wrapper/maven-wrapper/3.2.0/maven-wrapper-3.2.0.jar' -OutFile '%__MVNW_WRAPPER_JAR__%'"
)

@SET MAVEN_WRAPPER_PROPERTIES=%~dp0.mvn\wrapper\maven-wrapper.properties
@FOR /F "tokens=2 delims==" %%a IN ('findstr "distributionUrl" "%MAVEN_WRAPPER_PROPERTIES%"') DO (
  @SET MAVEN_DISTRIBUTION_URL=%%a
)

@SET MAVEN_HOME=%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.9.6
@IF NOT EXIST "%MAVEN_HOME%\bin\mvn" (
  @ECHO Downloading Apache Maven 3.9.6...
  @SET MAVEN_ZIP=%TEMP%\apache-maven-3.9.6-bin.zip
  powershell -Command "Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.6/apache-maven-3.9.6-bin.zip' -OutFile '%TEMP%\apache-maven-3.9.6-bin.zip'"
  powershell -Command "Expand-Archive -Path '%TEMP%\apache-maven-3.9.6-bin.zip' -DestinationPath '%USERPROFILE%\.m2\wrapper\dists' -Force"
)

@SET JAVA_EXECUTABLE=java
%JAVA_EXECUTABLE% -classpath "%__MVNW_WRAPPER_JAR__%" org.apache.maven.wrapper.MavenWrapperMain %* 2>NUL
@IF ERRORLEVEL 1 (
  @SET M2_HOME=%MAVEN_HOME%
  @SET PATH=%MAVEN_HOME%\bin;%PATH%
  call "%MAVEN_HOME%\bin\mvn.cmd" %*
)
