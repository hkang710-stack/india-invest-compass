@echo off
rem Run daily by Windows Task Scheduler: add the last 2 days of news to data\news.json, drop news older than 30 days.
rem Then commit and push only the two news files so the live site updates (scripts\push-news.mjs).
cd /d "%~dp0.."
echo ==== %date% %time% >> logs\news.log
call npm run news -- 2 >> logs\news.log 2>&1
call npm run kotra >> logs\news.log 2>&1
node scripts\push-news.mjs >> logs\news.log 2>&1
