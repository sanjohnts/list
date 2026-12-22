import SwiftUI

@main
struct WishlistApp: App {
    var body: some Scene {
        WindowGroup {
            WishlistWebView()
                .frame(minWidth: 420, minHeight: 600)
                .ignoresSafeArea()
        }
        .defaultSize(width: 760, height: 900)
    }
}
