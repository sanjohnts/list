import CoreBluetooth
import Foundation

/// Lets the Android app find this Mac over Bluetooth and swap wish lists with it.
/// The Mac only answers: the phone starts every sync.
///
/// Each message goes in small pieces. The first byte of every piece is a flag:
/// `start` begins a list, `end` finishes one, `prepareRead` asks for this Mac's list.
/// The Android app (BluetoothSyncPlugin.java) uses the same service, pieces and flags.
final class BluetoothSync: NSObject, CBPeripheralManagerDelegate {
    private static let service = CBUUID(string: "7D2A0001-5C3E-4B8E-9F6A-2B1C0E4D9A10")
    private static let toPhone = CBUUID(string: "7D2A0002-5C3E-4B8E-9F6A-2B1C0E4D9A10")
    private static let toMac = CBUUID(string: "7D2A0003-5C3E-4B8E-9F6A-2B1C0E4D9A10")

    private static let start: UInt8 = 0x01
    private static let end: UInt8 = 0x02
    private static let prepareRead: UInt8 = 0x10

    /// This Mac's list, as the page last sent it.
    var payload = Data()
    /// Called with the combined list once the phone has sent all of it.
    var onReceive: ((String) -> Void)?

    private var manager: CBPeripheralManager!
    private var outgoing = Data()
    private var sent = 0
    private var incoming = Data()

    override init() {
        super.init()
        manager = CBPeripheralManager(delegate: self, queue: nil)
    }

    func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        guard peripheral.state == .poweredOn else { return }
        let service = CBMutableService(type: Self.service, primary: true)
        service.characteristics = [
            CBMutableCharacteristic(
                type: Self.toPhone, properties: .read, value: nil, permissions: .readable),
            CBMutableCharacteristic(
                type: Self.toMac, properties: .write, value: nil, permissions: .writeable),
        ]
        peripheral.removeAllServices()
        peripheral.add(service)
    }

    func peripheralManager(
        _ peripheral: CBPeripheralManager, didAdd service: CBService, error: Error?
    ) {
        guard error == nil else { return }
        peripheral.startAdvertising([
            CBAdvertisementDataServiceUUIDsKey: [Self.service],
            CBAdvertisementDataLocalNameKey: "Wishlist",
        ])
    }

    // The phone reads this Mac's list one piece at a time.
    func peripheralManager(_ peripheral: CBPeripheralManager, didReceiveRead request: CBATTRequest)
    {
        guard request.characteristic.uuid == Self.toPhone, request.offset == 0 else {
            peripheral.respond(to: request, withResult: .invalidOffset)
            return
        }
        let room = max(19, request.central.maximumUpdateValueLength - 1)
        let piece = outgoing.subdata(in: sent..<min(outgoing.count, sent + room))
        sent += piece.count
        request.value = Data([sent >= outgoing.count ? Self.end : 0]) + piece
        peripheral.respond(to: request, withResult: .success)
    }

    // The phone asks for the list, or sends the combined list, one piece at a time.
    func peripheralManager(
        _ peripheral: CBPeripheralManager, didReceiveWrite requests: [CBATTRequest]
    ) {
        for request in requests where request.characteristic.uuid == Self.toMac {
            guard let value = request.value, let flags = value.first else { continue }
            if flags & Self.prepareRead != 0 {
                outgoing = payload
                sent = 0
                continue
            }
            if flags & Self.start != 0 { incoming = Data() }
            incoming.append(value.dropFirst())
            if flags & Self.end != 0 {
                if let text = String(data: incoming, encoding: .utf8) { onReceive?(text) }
                incoming = Data()
            }
        }
        if let first = requests.first { peripheral.respond(to: first, withResult: .success) }
    }
}
