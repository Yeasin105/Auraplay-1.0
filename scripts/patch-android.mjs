import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidMain = path.join(root, 'android/app/src/main');
const manifestPath = path.join(androidMain, 'AndroidManifest.xml');
const stringsPath = path.join(androidMain, 'res/values/strings.xml');
const stylesPath = path.join(androidMain, 'res/values/styles.xml');
const icBgPath = path.join(androidMain, 'res/values/ic_launcher_background.xml');
const gradleGroovyPath = path.join(root, 'android/app/build.gradle');
const gradleKtsPath = path.join(root, 'android/app/build.gradle.kts');
const nativeTemplateDir = path.join(root, 'scripts/android-native');
const iconSrc = path.join(root, 'public/pwa-512x512.png');

const TARGET_VERSION_CODE = 2;
const TARGET_VERSION_NAME = '1.1';

if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml not found at:', manifestPath);
  process.exit(1);
}

// 1. Copy native Android Java classes & XML resources (Media3 service, plugin, video activity, layouts, drawables)
const copyRecursive = (src, dest) => {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
};

copyRecursive(path.join(nativeTemplateDir, 'java'), path.join(androidMain, 'java'));
copyRecursive(path.join(nativeTemplateDir, 'res'), path.join(androidMain, 'res'));
console.log('Copied native AndroidX Media3 Java classes, layouts, and drawables.');

// 2. Patch AndroidManifest.xml (permissions, foreground mediaPlayback service, video activity, configChanges)
let manifest = fs.readFileSync(manifestPath, 'utf8');

const permissions = [
  { name: 'android.permission.INTERNET', xml: '<uses-permission android:name="android.permission.INTERNET" />' },
  { name: 'android.permission.READ_MEDIA_AUDIO', xml: '<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />' },
  { name: 'android.permission.READ_MEDIA_VIDEO', xml: '<uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />' },
  { name: 'android.permission.READ_EXTERNAL_STORAGE', xml: '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />' },
  { name: 'android.permission.WAKE_LOCK', xml: '<uses-permission android:name="android.permission.WAKE_LOCK" />' },
  { name: 'android.permission.POST_NOTIFICATIONS', xml: '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />' },
  { name: 'android.permission.FOREGROUND_SERVICE', xml: '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />' },
  { name: 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK', xml: '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />' },
  { name: 'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS', xml: '<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />' },
];

const missingPermissions = permissions
  .filter((p) => !manifest.includes(`android:name="${p.name}"`))
  .map((p) => `    ${p.xml}`);

if (missingPermissions.length > 0) {
  manifest = manifest.replace(
    '</manifest>',
    `\n${missingPermissions.join('\n')}\n</manifest>`
  );
}

if (!manifest.includes('android:usesCleartextTraffic=')) {
  manifest = manifest.replace(
    /<application\b/,
    '<application\n        android:usesCleartextTraffic="true"'
  );
}

// Expand MainActivity configChanges so orientation/fullscreen changes do not recreate WebView
manifest = manifest.replace(
  /android:configChanges="([^"]*)"/,
  (_match, existing) => {
    const needed = ['orientation', 'screenSize', 'smallestScreenSize', 'screenLayout', 'uiMode', 'keyboardHidden'];
    const parts = new Set(existing.split('|').filter(Boolean));
    for (const n of needed) parts.add(n);
    return `android:configChanges="${Array.from(parts).join('|')}"`;
  }
);

const appInjections = [];

if (!manifest.includes('AuraPlaybackService')) {
  appInjections.push(`
        <service
            android:name=".AuraPlaybackService"
            android:exported="true"
            android:stopWithTask="false"
            android:foregroundServiceType="mediaPlayback">
            <intent-filter>
                <action android:name="androidx.media3.session.MediaSessionService" />
            </intent-filter>
        </service>`);
}

if (!manifest.includes('AuraVideoActivity')) {
  appInjections.push(`
        <activity
            android:name=".AuraVideoActivity"
            android:exported="false"
            android:configChanges="orientation|screenSize|smallestScreenSize|screenLayout|uiMode|keyboardHidden"
            android:theme="@style/AppTheme.NoActionBar" />`);
}

if (appInjections.length > 0) {
  manifest = manifest.replace(
    '</application>',
    `${appInjections.join('\n')}\n    </application>`
  );
}

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log('Patched AndroidManifest.xml with Media3 service, video activity, and all permissions.');

// 3. Patch Gradle version bump (versionCode 2 / versionName "1.1") & Media3 dependencies
const media3DepsGroovy = `
    // AndroidX Media3 (ExoPlayer + MediaSessionService + UI) for unstoppable playback & 16:9 video
    implementation "androidx.media3:media3-exoplayer:1.5.1"
    implementation "androidx.media3:media3-session:1.5.1"
    implementation "androidx.media3:media3-ui:1.5.1"
    implementation "androidx.media3:media3-common:1.5.1"
    implementation "androidx.media:media:1.7.0"
    implementation "androidx.core:core:1.15.0"
    implementation "androidx.annotation:annotation:1.9.1"
`;

const media3DepsKts = `
    // AndroidX Media3 (ExoPlayer + MediaSessionService + UI) for unstoppable playback & 16:9 video
    implementation("androidx.media3:media3-exoplayer:1.5.1")
    implementation("androidx.media3:media3-session:1.5.1")
    implementation("androidx.media3:media3-ui:1.5.1")
    implementation("androidx.media3:media3-common:1.5.1")
    implementation("androidx.media:media:1.7.0")
    implementation("androidx.core:core:1.15.0")
    implementation("androidx.annotation:annotation:1.9.1")
`;

if (fs.existsSync(gradleGroovyPath)) {
  let gradle = fs.readFileSync(gradleGroovyPath, 'utf8');
  gradle = gradle.replace(/\bversionCode\s+\d+/, `versionCode ${TARGET_VERSION_CODE}`);
  gradle = gradle.replace(/\bversionName\s+["'][^"']*["']/, `versionName "${TARGET_VERSION_NAME}"`);
  if (!gradle.includes('androidx.media3:media3-exoplayer')) {
    gradle = gradle.replace(/\bdependencies\s*\{/, `dependencies {\n${media3DepsGroovy}`);
  }
  fs.writeFileSync(gradleGroovyPath, gradle, 'utf8');
  console.log(`Updated build.gradle -> versionCode ${TARGET_VERSION_CODE}, versionName "${TARGET_VERSION_NAME}", added Media3 deps.`);
} else if (fs.existsSync(gradleKtsPath)) {
  let gradle = fs.readFileSync(gradleKtsPath, 'utf8');
  gradle = gradle.replace(/\bversionCode\s*=\s*\d+/, `versionCode = ${TARGET_VERSION_CODE}`);
  gradle = gradle.replace(/\bversionName\s*=\s*["'][^"']*["']/, `versionName = "${TARGET_VERSION_NAME}"`);
  if (!gradle.includes('androidx.media3:media3-exoplayer')) {
    gradle = gradle.replace(/\bdependencies\s*\{/, `dependencies {\n${media3DepsKts}`);
  }
  fs.writeFileSync(gradleKtsPath, gradle, 'utf8');
  console.log(`Updated build.gradle.kts -> versionCode ${TARGET_VERSION_CODE}, versionName "${TARGET_VERSION_NAME}", added Media3 deps.`);
}

// 4. Update Android app label to বাংলা "ওরা প্লে"
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  stringsXml = stringsXml.replace(
    /<string name="app_name">.*?<\/string>/,
    '<string name="app_name">ওরা প্লে</string>'
  );
  stringsXml = stringsXml.replace(
    /<string name="title_activity_main">.*?<\/string>/,
    '<string name="title_activity_main">ওরা প্লে</string>'
  );
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
  console.log('Updated strings.xml app_name to ওরা প্লে.');
}

// 5. Match dark obsidian status bar / splash / adaptive icon background
if (fs.existsSync(stylesPath)) {
  let stylesXml = fs.readFileSync(stylesPath, 'utf8');
  if (!stylesXml.includes('android:statusBarColor')) {
    stylesXml = stylesXml.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      `$1\n        <item name="android:windowBackground">#060913</item>\n        <item name="android:colorBackground">#060913</item>\n        <item name="android:statusBarColor">#060913</item>\n        <item name="android:navigationBarColor">#060913</item>`
    );
    fs.writeFileSync(stylesPath, stylesXml, 'utf8');
  }
}

if (fs.existsSync(icBgPath)) {
  let icBgXml = fs.readFileSync(icBgPath, 'utf8');
  icBgXml = icBgXml.replace(
    /<color name="ic_launcher_background">.*?<\/color>/,
    '<color name="ic_launcher_background">#060913</color>'
  );
  fs.writeFileSync(icBgPath, icBgXml, 'utf8');
  console.log('Updated ic_launcher_background.xml to #060913.');
}

// 6. Generate custom Aura Play mipmap launcher icons from public/pwa-512x512.png
if (fs.existsSync(iconSrc)) {
  const densities = [
    { dir: 'mipmap-mdpi', size: 48 },
    { dir: 'mipmap-hdpi', size: 72 },
    { dir: 'mipmap-xhdpi', size: 96 },
    { dir: 'mipmap-xxhdpi', size: 144 },
    { dir: 'mipmap-xxxhdpi', size: 192 },
  ];

  let hasConvert = false;
  try {
    execSync('which convert', { stdio: 'ignore' });
    hasConvert = true;
  } catch {
    hasConvert = false;
  }

  for (const { dir, size } of densities) {
    const outDir = path.join(androidMain, 'res', dir);
    if (!fs.existsSync(outDir)) continue;
    for (const filename of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      const target = path.join(outDir, filename);
      try {
        if (hasConvert) {
          const innerSize = filename === 'ic_launcher_foreground.png' ? Math.round(size * 0.72) : size;
          execSync(
            `convert "${iconSrc}" -resize ${innerSize}x${innerSize} -background "#060913" -gravity center -extent ${size}x${size} "${target}"`,
            { stdio: 'ignore' }
          );
        } else {
          fs.copyFileSync(iconSrc, target);
        }
      } catch (err) {
        console.warn(`Icon patch skipped for ${dir}/${filename}:`, err?.message || err);
      }
    }
  }
  console.log('Copied custom Aura Play orb launcher icons.');
}
