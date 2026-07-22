#!/bin/bash

# Exit immediately if a command exits with a non-zero status
set -e

# Detect local Java compiler from the system
LOCAL_JDK="/home/muklis/.vscode/extensions/sonarsource.sonarlint-vscode-5.6.0-linux-x64/jre/21.0.11-linux-x86_64.tar/bin"
if [ -f "$LOCAL_JDK/javac" ]; then
    JAVAC="$LOCAL_JDK/javac"
    JAVA="$LOCAL_JDK/java"
else
    # Fallback to path variables
    if ! command -v javac &> /dev/null; then
        echo "Error: javac (Java compiler) is not installed and could not be detected."
        exit 1
    fi
    JAVAC="javac"
    JAVA="java"
fi

echo "=========================================================="
echo "    JDevBox Setup: Compiling Frontend Web-API Host"
echo "=========================================================="
echo "Using compiler: $JAVAC"

# Recreate bin build directory
mkdir -p bin

# Run compilation
$JAVAC -d bin src/app/*.java
echo "Compilation successful. Class files placed in './bin/'."

# Launch the Application
echo "Starting JDevBox Application Server..."
echo "Press Ctrl+C to shut down the server."
echo "----------------------------------------------------------"
$JAVA -cp bin app.App
