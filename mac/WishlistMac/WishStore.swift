import Foundation

/// The wishes the widget shows, kept where both the app and the widget can read them.
enum WishStore {
    static let key = "wishes"

    static var defaults: UserDefaults {
        let group = Bundle.main.object(forInfoDictionaryKey: "AppGroup") as? String ?? ""
        return UserDefaults(suiteName: group) ?? .standard
    }
}
