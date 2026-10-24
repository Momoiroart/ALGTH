import { defineConfig } from '@playwright/test';
// Relief all-lesson Guess → Practise → game sweep on the sleeping build (preview at SWEEP_URL), every size; real GPU.
const gpu = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'];
const out = process.env.SWEEP_OUT ?? 'D:/prototype1/review/2026-10-24_lesson-sweep';
export default defineConfig({testDir:'.',testMatch:'lessonsweep2.review.ts',outputDir:`${out}/test-results`,workers:Number(process.env.SWEEP_WORKERS ?? 2),timeout:300000,expect:{timeout:20000},reporter:[['line']],use:{baseURL:process.env.SWEEP_URL ?? 'http://127.0.0.1:5191',browserName:'chromium',screenshot:'only-on-failure',launchOptions:{args:gpu}},projects:[
  {name:'pc',metadata:{lang:'en'},use:{viewport:{width:1440,height:900}}},
  {name:'tablet',metadata:{lang:'th'},use:{viewport:{width:820,height:1180},hasTouch:true}},
  {name:'phone',metadata:{lang:'en'},use:{viewport:{width:390,height:844},hasTouch:true,isMobile:true}},
]});
