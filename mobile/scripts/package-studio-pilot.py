"""Package verified Capacitor assets and required Android Gradle sources for a PC build."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json
import re


def main():
    parser = ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--origin", required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"https://[a-z0-9.-]+", args.origin):
        raise SystemExit("Use the exact HTTPS origin for the isolated native feed.")
    mobile = Path(__file__).resolve().parents[1]
    root = "TTL-Android-v522/"
    android = mobile / "android"
    assets = android / "app/src/main/assets/public"
    web = (assets / "index.html").read_bytes()
    if not any(args.origin.encode() in file.read_bytes() for file in (assets / "assets").glob("index-*.js")):
        raise SystemExit("The verified native origin is missing from the Android web bundle.")
    if "ttlVersionCode" not in (android / "app/build.gradle").read_text():
        raise SystemExit("The Gradle source must read its version code from -PttlVersionCode.")
    packages = ["android", "app", "filesystem", "share"]
    exclude = {".gradle", ".git", ".idea", ".DS_Store", "build", "local.properties", "google-services.json"}
    no_keys = {".jks", ".keystore", ".p12", ".pem", ".apk", ".aab"}
    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        raise SystemExit("Choose an unused output file.")

    def add_tree(z, source, prefix):
        if not source.is_dir():
            raise SystemExit("Required project directory is missing: " + str(source))
        for f in sorted(source.rglob("*")):
            rel = f.relative_to(source)
            if f.is_symlink() or not f.is_file() or exclude.intersection(rel.parts) or f.suffix.lower() in no_keys or f.name.startswith(".env"):
                continue
            z.write(f, root + prefix + rel.as_posix())

    try:
        with ZipFile(output, "x", ZIP_DEFLATED, compresslevel=6) as z:
            add_tree(z, android, "android/")
            for package in packages:
                add_tree(z, mobile / "node_modules/@capacitor" / package, "node_modules/@capacitor/" + package + "/")
            for name in ("BAT_DAU.txt", "TAO_APK_THU.cmd", "TAO_APK_VA_MAY_AO.cmd", "AndroidTrial.java"):
                z.write(mobile / "studio-kit" / name, root + name)
            z.writestr(root + "THONG_TIN_GOI.json", json.dumps({
                "type": "Android Studio debug project", "applicationId": "toitulap.app",
                "expectedAPK": "Toi-Tu-Lap-v522-debug.apk", "readOnlyFeedOrigin": args.origin,
                "indexSHA256": sha256(web).hexdigest(),
            }, ensure_ascii=False, indent=2))
        with ZipFile(output) as z:
            expected = (
                "android/gradlew.bat", "android/gradle/wrapper/gradle-wrapper.jar",
                "android/app/src/main/assets/public/index.html", "android/app/src/main/assets/capacitor.config.json",
                "node_modules/@capacitor/android/capacitor/build.gradle",
                "node_modules/@capacitor/app/android/build.gradle", "node_modules/@capacitor/filesystem/android/build.gradle",
                "node_modules/@capacitor/share/android/build.gradle", "TAO_APK_THU.cmd", "AndroidTrial.java",
            )
            if any(root + file not in z.namelist() for file in expected) or z.testzip() is not None:
                raise SystemExit("Android Studio ZIP verification failed.")
            config = json.loads(z.read(root + "android/app/src/main/assets/capacitor.config.json"))
            if config.get("server", {}).get("url") or config.get("server", {}).get("cleartext") is not False:
                raise SystemExit("The native preview must use packaged assets and HTTPS.")
            print(json.dumps({"files": len(z.namelist()), "bytes": output.stat().st_size, "sha256": sha256(output.read_bytes()).hexdigest()}))
    except BaseException:
        output.unlink(missing_ok=True)
        raise


if __name__ == "__main__":
    main()
