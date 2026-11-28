import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const sdk=process.env.ANDROID_SDK_ROOT||process.env.ANDROID_HOME||'';
const java=spawnSync('java',['-version'],{encoding:'utf8'}),version=(java.stderr+java.stdout).match(/version "(\d+)/)?.[1];
const open=[];if(!sdk||!existsSync(sdk+'/platforms/android-36/android.jar'))open.push('Android SDK Platform 36');if(!version||Number(version)<21)open.push('JDK 21 or later (Android Studio bundled JDK)');
console.log(JSON.stringify({sdkConfigured:!!sdk,javaMajor:version||null,missing:open},null,2));if(open.length)process.exitCode=2;
