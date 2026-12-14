import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const gradleFile = path.join(androidDir, 'app', 'build.gradle');
const noBump = process.argv.includes('--no-bump');

let gradleContent = fs.readFileSync(gradleFile, 'utf8');
const codeMatch = gradleContent.match(/versionCode\s+(\d+)/);
const nameMatch = gradleContent.match(/versionName\s+"([^"]+)"/);

if (!codeMatch || !nameMatch) {
  throw new Error('Could not find versionCode or versionName in android/app/build.gradle');
}

let versionCode = parseInt(codeMatch[1], 10);
let versionName = nameMatch[1];

if (!noBump) {
  versionCode += 1;
  const parts = versionName.split('.').map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  parts[2] += 1;
  versionName = parts.join('.');

  gradleContent = gradleContent
    .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
    .replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);

  fs.writeFileSync(gradleFile, gradleContent, 'utf8');
  console.log(`Updated Android version to v${versionName} (versionCode ${versionCode})`);
} else {
  console.log(`Building Android v${versionName} (versionCode ${versionCode})`);
}

const appVersionFile = path.join(rootDir, 'src', 'lib', 'appVersion.ts');
fs.writeFileSync(
  appVersionFile,
  `// Auto-synced with android/app/build.gradle by scripts/build-apk.mjs\nexport const APP_VERSION = '${versionName}';\nexport const APP_VERSION_CODE = ${versionCode};\nexport const GITHUB_REPO = 'Novaesweb/Mia-conta-';\n`,
  'utf8',
);

const javaCandidates = [
  'E:\\Imagens1\\jbr',
  'C:\\Program Files\\Android\\Android Studio\\jbr',
  process.env.JAVA_HOME,
].filter(Boolean);

const javaHome = javaCandidates.find((p) => fs.existsSync(path.join(p, 'bin', 'java.exe')));
const androidSdk =
  process.env.ANDROID_HOME ||
  process.env.ANDROID_SDK_ROOT ||
  path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Android', 'Sdk');

const env = {
  ...process.env,
  ...(javaHome ? { JAVA_HOME: javaHome, PATH: `${path.join(javaHome, 'bin')};${process.env.PATH}` } : {}),
  ANDROID_HOME: androidSdk,
  ANDROID_SDK_ROOT: androidSdk,
};

console.log('1/3 Building web bundle...');
execSync('npm.cmd run build', { cwd: rootDir, stdio: 'inherit', env });

console.log('2/3 Syncing Capacitor Android...');
execSync('npx.cmd cap sync android', { cwd: rootDir, stdio: 'inherit', env });

console.log('3/3 Compiling signed release APK...');
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
execSync(`${gradlew} assembleRelease`, { cwd: androidDir, stdio: 'inherit', env });

const apkSource = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!fs.existsSync(apkSource)) {
  throw new Error(`APK not found at ${apkSource}`);
}

const downloadsDir = path.join(os.homedir(), 'Downloads');
const latestApk = path.join(downloadsDir, 'Contas-em-Dia.apk');
const versionedApk = path.join(downloadsDir, `Contas-em-Dia-v${versionName}.apk`);

fs.copyFileSync(apkSource, latestApk);
fs.copyFileSync(apkSource, versionedApk);

const sizeMb = (fs.statSync(latestApk).size / (1024 * 1024)).toFixed(2);
console.log(`\nAPK pronto (${sizeMb} MB):`);
console.log(`- ${latestApk}`);
console.log(`- ${versionedApk}`);
