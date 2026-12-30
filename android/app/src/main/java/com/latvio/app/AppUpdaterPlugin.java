package com.latvio.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Downloads a release APK and hands it to Android's installer. The installer
 * asks the user to confirm, and refuses an APK signed with a different key.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final String APK_MIME_TYPE = "application/vnd.android.package-archive";
    private static final int TIMEOUT_MS = 30_000;

    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url");
        if (url == null) {
            call.reject("url is required");
            return;
        }

        // Its own thread: Capacitor runs all plugin calls on a single shared one.
        new Thread(() -> {
            try {
                downloadTo(apkFile(), url);
                call.resolve();
            } catch (IOException e) {
                call.reject("Download failed", e);
            }
        }).start();
    }

    @PluginMethod
    public void install(PluginCall call) {
        String authority = getContext().getPackageName() + ".fileprovider";
        Uri apk = FileProvider.getUriForFile(getContext(), authority, apkFile());
        Intent intent = new Intent(Intent.ACTION_VIEW)
            .setDataAndType(apk, APK_MIME_TYPE)
            // Clearing the task drops an "App installed" screen left open by the last
            // update, which Android would otherwise show again instead of installing.
            .addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION |
                    Intent.FLAG_ACTIVITY_NEW_TASK |
                    Intent.FLAG_ACTIVITY_CLEAR_TASK
            );
        try {
            getContext().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("No installer available", e);
        }
    }

    private File apkFile() {
        return new File(getContext().getCacheDir(), "update.apk");
    }

    private void downloadTo(File file, String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(TIMEOUT_MS);
        connection.setReadTimeout(TIMEOUT_MS);
        try {
            int status = connection.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) {
                throw new IOException("Server answered " + status);
            }
            try (InputStream in = connection.getInputStream(); OutputStream out = new FileOutputStream(file)) {
                copy(in, out, connection.getContentLengthLong());
            }
        } finally {
            connection.disconnect();
        }
    }

    private void copy(InputStream in, OutputStream out, long total) throws IOException {
        byte[] buffer = new byte[64 * 1024];
        long done = 0;
        long reportedPercent = 0;
        for (int read = in.read(buffer); read != -1; read = in.read(buffer)) {
            out.write(buffer, 0, read);
            done += read;
            long percent = total > 0 ? (done * 100) / total : 0;
            if (percent > reportedPercent) {
                reportedPercent = percent;
                notifyListeners("progress", new JSObject().put("fraction", percent / 100.0));
            }
        }
    }
}
