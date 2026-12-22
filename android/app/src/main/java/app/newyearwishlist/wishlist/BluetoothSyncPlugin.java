package app.newyearwishlist.wishlist;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Swaps wish lists with the Mac app over Bluetooth. The phone finds the Mac, reads
 * its list, and after the page has combined the two lists, writes the result back.
 *
 * <p>Each message goes in small pieces. The first byte of every piece is a flag:
 * START begins a list, END finishes one, PREPARE_READ asks the Mac to get its list ready.
 * The Mac app (BluetoothSync.swift) uses the same service, pieces and flags.
 */
@SuppressLint("MissingPermission") // Checked in fetch() before any Bluetooth call.
@CapacitorPlugin(
    name = "BluetoothSync",
    permissions = {
        @Permission(
            alias = "bluetooth",
            strings = { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT }
        ),
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION })
    }
)
public class BluetoothSyncPlugin extends Plugin {

    static final UUID SERVICE = UUID.fromString("7d2a0001-5c3e-4b8e-9f6a-2b1c0e4d9a10");
    static final UUID TO_PHONE = UUID.fromString("7d2a0002-5c3e-4b8e-9f6a-2b1c0e4d9a10");
    static final UUID TO_MAC = UUID.fromString("7d2a0003-5c3e-4b8e-9f6a-2b1c0e4d9a10");

    private static final byte START = 0x01;
    private static final byte END = 0x02;
    private static final byte PREPARE_READ = 0x10;
    private static final long TIME_LIMIT_MS = 20_000;

    private static final String NOT_FOUND =
        "Couldn’t find your Mac. Open New Year Wishlist on the Mac, turn on Bluetooth, and keep the phone close.";
    private static final String NO_ANSWER = "Your Mac stopped answering. Try again.";

    // Bluetooth answers on its own threads; everything below runs on the main thread.
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable timeout = () -> fail(this.scanCallback != null ? NOT_FOUND : NO_ANSWER);

    private PluginCall pending;
    private ScanCallback scanCallback;
    private BluetoothLeScanner scanner;
    private BluetoothGatt gatt;
    private BluetoothGattCharacteristic toPhone;
    private BluetoothGattCharacteristic toMac;
    private int pieceSize = 19;
    private ByteArrayOutputStream incoming;
    private List<byte[]> outgoing;
    private int outgoingIndex;

    // Android 12 and later ask for "Nearby devices"; older versions ask for location.
    private String permissionAlias() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? "bluetooth" : "location";
    }

    @PluginMethod
    public void fetch(PluginCall call) {
        if (getPermissionState(permissionAlias()) != PermissionState.GRANTED) {
            requestPermissionForAlias(permissionAlias(), call, "permissionAnswered");
            return;
        }
        main.post(() -> startFetch(call));
    }

    @PermissionCallback
    private void permissionAnswered(PluginCall call) {
        if (getPermissionState(permissionAlias()) == PermissionState.GRANTED) {
            main.post(() -> startFetch(call));
        } else {
            call.reject("To sync, allow this app to use Bluetooth (Nearby devices) in the phone’s Settings.");
        }
    }

    @PluginMethod
    public void send(PluginCall call) {
        String payload = call.getString("payload");
        main.post(() -> startSend(call, payload));
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        main.post(() -> {
            fail(null);
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        main.post(() -> fail(null));
    }

    private void startFetch(PluginCall call) {
        if (pending != null) {
            call.reject("A sync is already running.");
            return;
        }
        fail(null); // Drop any connection left from an unfinished sync.
        BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter adapter = manager == null ? null : manager.getAdapter();
        if (adapter == null) {
            call.reject("This phone doesn’t have Bluetooth.");
            return;
        }
        scanner = adapter.isEnabled() ? adapter.getBluetoothLeScanner() : null;
        if (scanner == null) {
            call.reject("Turn on Bluetooth, then try again.");
            return;
        }

        pending = call;
        incoming = new ByteArrayOutputStream();
        scanCallback = new ScanCallback() {
            @Override
            public void onScanResult(int callbackType, ScanResult result) {
                main.post(() -> connect(result.getDevice()));
            }

            @Override
            public void onScanFailed(int errorCode) {
                main.post(() -> fail("Bluetooth search didn’t start. Turn Bluetooth off and on, then try again."));
            }
        };
        ScanFilter filter = new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SERVICE)).build();
        ScanSettings settings = new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build();
        scanner.startScan(Collections.singletonList(filter), settings, scanCallback);
        restartTimer();
    }

    private void connect(BluetoothDevice device) {
        if (scanCallback == null || gatt != null) return; // Already found the Mac.
        stopScan();
        gatt = device.connectGatt(getContext(), false, callback, BluetoothDevice.TRANSPORT_LE);
        restartTimer();
    }

    private void startSend(PluginCall call, String payload) {
        if (gatt == null || toMac == null || payload == null) {
            call.reject("Lost the connection to your Mac. Try again.");
            return;
        }
        byte[] data = payload.getBytes(StandardCharsets.UTF_8);
        outgoing = new ArrayList<>();
        int start = 0;
        do {
            int end = Math.min(data.length, start + pieceSize);
            byte[] piece = new byte[end - start + 1];
            piece[0] = (byte) ((start == 0 ? START : 0) | (end == data.length ? END : 0));
            System.arraycopy(data, start, piece, 1, end - start);
            outgoing.add(piece);
            start = end;
        } while (start < data.length);
        outgoingIndex = 0;
        pending = call;
        restartTimer();
        write(outgoing.get(0));
    }

    private final BluetoothGattCallback callback = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(BluetoothGatt g, int status, int newState) {
            main.post(() -> {
                if (g != gatt) return;
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    g.requestMtu(517); // Bigger pieces make the sync faster.
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    fail("Lost the connection to your Mac. Try again.");
                }
            });
        }

        @Override
        public void onMtuChanged(BluetoothGatt g, int mtu, int status) {
            main.post(() -> {
                if (g != gatt) return;
                // 3 bytes of each Bluetooth packet are overhead, and 1 is our flag.
                int packet = status == BluetoothGatt.GATT_SUCCESS ? mtu : 23;
                pieceSize = Math.max(19, packet - 4);
                g.discoverServices();
            });
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt g, int status) {
            main.post(() -> {
                if (g != gatt) return;
                BluetoothGattService service = g.getService(SERVICE);
                toPhone = service == null ? null : service.getCharacteristic(TO_PHONE);
                toMac = service == null ? null : service.getCharacteristic(TO_MAC);
                if (toPhone == null || toMac == null) {
                    fail("That Mac isn’t ready. Open New Year Wishlist on it and try again.");
                    return;
                }
                write(new byte[] { PREPARE_READ });
            });
        }

        @Override
        public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
            main.post(() -> {
                if (g != gatt) return;
                if (status != BluetoothGatt.GATT_SUCCESS) {
                    fail("Couldn’t send to your Mac. Try again.");
                } else if (outgoing == null) {
                    g.readCharacteristic(toPhone); // The Mac has its list ready.
                } else if (++outgoingIndex < outgoing.size()) {
                    write(outgoing.get(outgoingIndex));
                } else {
                    PluginCall call = pending;
                    pending = null;
                    fail(null); // Done: disconnect.
                    call.resolve();
                }
            });
        }

        @Override
        public void onCharacteristicRead(
            BluetoothGatt g,
            BluetoothGattCharacteristic c,
            byte[] value,
            int status
        ) {
            main.post(() -> received(g, value, status));
        }

        @Override
        @SuppressWarnings("deprecation")
        public void onCharacteristicRead(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
            // Android 12 and older only call this version.
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                byte[] value = c.getValue();
                main.post(() -> received(g, value, status));
            }
        }
    };

    private void received(BluetoothGatt g, byte[] value, int status) {
        if (g != gatt) return;
        if (status != BluetoothGatt.GATT_SUCCESS || value == null || value.length == 0) {
            fail("Couldn’t read the list from your Mac. Try again.");
            return;
        }
        incoming.write(value, 1, value.length - 1);
        if ((value[0] & END) == 0) {
            g.readCharacteristic(toPhone);
            return;
        }
        JSObject result = new JSObject();
        result.put("payload", new String(incoming.toByteArray(), StandardCharsets.UTF_8));
        PluginCall call = pending;
        pending = null;
        restartTimer(); // Disconnects if the page never sends the list back.
        call.resolve(result);
    }

    @SuppressWarnings("deprecation")
    private void write(byte[] value) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            gatt.writeCharacteristic(toMac, value, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
        } else {
            toMac.setWriteType(BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT);
            toMac.setValue(value);
            gatt.writeCharacteristic(toMac);
        }
    }

    private void restartTimer() {
        main.removeCallbacks(timeout);
        main.postDelayed(timeout, TIME_LIMIT_MS);
    }

    private void stopScan() {
        if (scanCallback != null && scanner != null) {
            try {
                scanner.stopScan(scanCallback);
            } catch (IllegalStateException ignored) {
                // Bluetooth was turned off; the scan has already stopped.
            }
        }
        scanCallback = null;
    }

    /** Disconnects, and tells the page why when a message is given. */
    private void fail(String message) {
        main.removeCallbacks(timeout);
        stopScan();
        if (gatt != null) {
            gatt.disconnect();
            gatt.close();
            gatt = null;
        }
        toPhone = null;
        toMac = null;
        outgoing = null;
        PluginCall call = pending;
        pending = null;
        if (call != null && message != null) call.reject(message);
    }
}
