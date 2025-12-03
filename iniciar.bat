@echo off
title FII Dashboard - Iniciando...
echo ==========================================
echo      INICIANDO SEU SISTEMA DE FIIS 🚀
echo ==========================================
echo.

echo 1. Verificando Docker...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERRO: O Docker nao esta instalado ou nao esta no PATH.
    pause
    exit
)

echo 2. Subindo os containers (Banco, Backend e Frontend)...
docker-compose up -d

echo.
echo 3. Aguardando o sistema ligar (15 segundos)...
timeout /t 15

echo.
echo 4. Abrindo o navegador...
start http://localhost:3000

echo.
echo ==========================================
echo      SISTEMA RODANDO EM 2º PLANO!
echo ==========================================
echo Para parar o sistema, rode 'docker-compose down' no terminal.
echo.
pause