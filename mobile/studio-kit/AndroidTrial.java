import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import java.util.zip.ZipFile;

// Source-file launcher. Uses the same JDK 21 as Gradle; no Node.js dependency.
class AndroidTrial {
    private static final String APP = "vn.toitulap.prototype";
    private static final String DEVICE = "TTL_v522_API36";
    private static final int PORT = 5580;
    private static final String SERIAL = "emulator-" + PORT;
    private static final byte[] PNG = {(byte)137,80,78,71,13,10,26,10};
    private record Result(int code, String text) {}
    private final Path project, sdk, avds, apk, adb, emulator;
    private final boolean windows = System.getProperty("os.name").startsWith("Windows");

    AndroidTrial(Path project, Path sdk, Path avds) {
        this.project = project.toAbsolutePath().normalize();
        this.sdk = sdk.toAbsolutePath().normalize();
        this.avds = avds.toAbsolutePath().normalize();
        apk = this.project.resolve("Toi-Tu-Lap-v522-debug.apk");
        adb = this.sdk.resolve("platform-tools/adb" + (windows ? ".exe" : ""));
        emulator = this.sdk.resolve("emulator/emulator" + (windows ? ".exe" : ""));
    }

    private ProcessBuilder process(List<String> args) {
        var builder = new ProcessBuilder(args).directory(project.toFile()).redirectErrorStream(true);
        Map<String,String> env = builder.environment();
        env.put("ANDROID_HOME",sdk.toString());
        env.put("ANDROID_SDK_ROOT",sdk.toString());
        env.put("ANDROID_AVD_HOME",avds.toString());
        return builder;
    }

    private Result run(List<String> args, Duration limit) throws Exception {
        Path output = Files.createTempFile(project,"ttl-command-",".log");
        try {
            var p = process(args).redirectOutput(output.toFile()).start();
            if (!p.waitFor(limit.toMillis(),TimeUnit.MILLISECONDS)) {
                p.destroyForcibly().waitFor(5,TimeUnit.SECONDS);
                return new Result(124,"Command timed out.");
            }
            return new Result(p.exitValue(),Files.readString(output,StandardCharsets.UTF_8).strip());
        } finally {
            Files.deleteIfExists(output);
        }
    }

    private Result adb(Duration timeout, String... args) throws Exception {
        var command = new ArrayList<>(List.of(adb.toString(),"-s",SERIAL));
        command.addAll(List.of(args));
        return run(command,timeout);
    }

    private static void require(boolean condition, String message) throws IOException {
        if (!condition) throw new IOException(message);
    }

    private boolean occupied(int port) {
        try (var socket = new Socket()) {
            socket.connect(new InetSocketAddress(InetAddress.getLoopbackAddress(),port),350);
            return true;
        } catch (IOException unused) {
            return false;
        }
    }

    private String avdName() throws Exception {
        var result = adb(Duration.ofSeconds(4),"emu","avd","name");
        return result.code == 0 && !result.text.isBlank() ? result.text.lines().findFirst().orElse("").strip() : "";
    }

    private void verifyApk() throws Exception {
        require(Files.isRegularFile(apk),"Missing the v522 APK. Run TAO_APK_THU.cmd first.");
        try (var zip = new ZipFile(apk.toFile())) {
            for (String file : List.of("AndroidManifest.xml","classes.dex","assets/public/index.html"))
                require(zip.getEntry(file)!=null,"APK is missing " + file);
        }
        var tools = sdk.resolve("build-tools/36.0.0");
        var java = Path.of(System.getProperty("java.home"),"bin",windows?"java.exe":"java");
        var signed = run(List.of(java.toString(),"-jar",tools.resolve("lib/apksigner.jar").toString(),"verify",apk.toString()),Duration.ofSeconds(45));
        require(signed.code==0,"APK signature check failed: " + signed.text);
        var badging = run(List.of(tools.resolve(windows?"aapt2.exe":"aapt2").toString(),"dump","badging",apk.toString()),Duration.ofSeconds(30));
        require(badging.code==0 && badging.text.lines().anyMatch(s->s.startsWith("package: name='"+APP+"'")&&s.contains("versionCode='522'"))
            && badging.text.lines().anyMatch("application-debuggable"::equals),"APK must be the v522 guest debug build.");
    }

    private void screenshot() throws Exception {
        Path part = Files.createTempFile(project,"ttl-screen-",".png");
        try {
            var capture = process(List.of(adb.toString(),"-s",SERIAL,"exec-out","screencap","-p"))
                .redirectErrorStream(false).redirectError(ProcessBuilder.Redirect.DISCARD).redirectOutput(part.toFile()).start();
            if (!capture.waitFor(20,TimeUnit.SECONDS)) {
                capture.destroyForcibly().waitFor(5,TimeUnit.SECONDS);
                System.out.println("App launched; screenshot timed out.");
                return;
            }
            try (var input = Files.newInputStream(part)) {
                if (capture.exitValue()!=0 || !Arrays.equals(PNG,input.readNBytes(8))) {
                    System.out.println("App launched; screenshot could not be saved.");
                    return;
                }
            }
            Files.move(part,project.resolve("Toi-Tu-Lap-v522-may-ao.png"),StandardCopyOption.REPLACE_EXISTING);
            System.out.println("Screenshot: Toi-Tu-Lap-v522-may-ao.png");
        } finally {
            Files.deleteIfExists(part);
        }
    }

    private void start() throws Exception {
        verifyApk();
        require(Files.isRegularFile(adb) && Files.isRegularFile(emulator),"Install Android Emulator and Platform-Tools in SDK Manager.");
        require(Files.isRegularFile(avds.resolve(DEVICE+".ini")),"The kit's AVD has not been created.");
        require(avdName().isBlank() && !occupied(PORT) && !occupied(PORT+1),
            "Emulator port 5580 or 5581 is already in use. Close that emulator before retrying. No APK was installed.");
        var accel=run(List.of(emulator.toString(),"-accel-check"),Duration.ofSeconds(30));
        require(accel.code==0 && Pattern.compile("(?m)^accel:\\s*0\\s*$").matcher(accel.text).find(),
            "Emulator acceleration is unavailable. Open Android Studio Device Manager and check its virtualization diagnostic.\n"+accel.text);
        var launched=process(List.of(emulator.toString(),"-avd",DEVICE,"-port",Integer.toString(PORT),"-no-boot-anim","-no-snapshot","-gpu","auto"))
            .redirectOutput(project.resolve("EMULATOR.log").toFile()).start();
        System.out.println("Waiting for the isolated Android emulator to boot...");
        long deadline=System.nanoTime()+Duration.ofMinutes(5).toNanos();
        boolean ready=false;
        while (System.nanoTime()<deadline) {
            if (!launched.isAlive()) throw new IOException("Emulator closed during boot. See EMULATOR.log.");
            var boot=adb(Duration.ofSeconds(6),"shell","getprop","sys.boot_completed");
            if (boot.code==0 && boot.text.equals("1")) {
                ready=true;break;
            }
            Thread.sleep(2000);
        }
        require(ready,"Emulator boot timed out. See EMULATOR.log.");
        require(avdName().equals(DEVICE),"The connected emulator is not this kit's AVD. No APK was installed.");
        var installed=adb(Duration.ofMinutes(2),"install","-r",apk.toString());
        require(installed.code==0 && installed.text.lines().anyMatch("Success"::equals),"APK install failed: "+installed.text);
        var opened=adb(Duration.ofSeconds(45),"shell","am","start","-W","-n",APP+"/.MainActivity");
        require(opened.code==0 && opened.text.lines().anyMatch(s->s.strip().equals("Status: ok")),"App did not open: "+opened.text);
        System.out.println("Tôi Tự Lập v522 is open on "+DEVICE+" ("+SERIAL+").");
        screenshot();
    }

    public static void main(String[] args) {
        try {
            if(args.length!=3) throw new IOException("Run TAO_APK_VA_MAY_AO.cmd.");
            new AndroidTrial(Path.of(args[0]),Path.of(args[1]),Path.of(args[2])).start();
        } catch(Exception error) {
            System.err.println(error.getMessage());
            System.exit(2);
        }
    }
}
