import SwiftUI
import WidgetKit

private let night = Color(red: 0x14 / 255, green: 0x21 / 255, blue: 0x1D / 255)
private let paper = Color(red: 0xEF / 255, green: 0xF2 / 255, blue: 0xFA / 255)
private let red = Color(red: 0x97 / 255, green: 0x0C / 255, blue: 0x10 / 255)
private let muted = Color(red: 0xC9 / 255, green: 0xCC / 255, blue: 0xD1 / 255)

struct WishEntry: TimelineEntry {
    let date: Date
    let year: Int
    let countdown: String
    let total: Int
    let cameTrue: Int
    let open: [String]

    var progress: String {
        if total == 0 { return "No wishes yet. Click to write one." }
        if open.isEmpty { return "All \(total) wishes came true!" }
        return "\(cameTrue) of \(total) came true"
    }

    private struct Wish: Decodable {
        let text: String
        let done: Bool?
    }

    /// Reads the list the app saved. Same year rule as the app:
    /// July to December looks ahead to next year.
    static func load(at date: Date) -> WishEntry {
        let calendar = Calendar.current
        var year = calendar.component(.year, from: date)
        let countdown: String
        if calendar.component(.month, from: date) <= 6 {
            countdown = "Happy \(year)!"
        } else {
            year += 1
            let newYear = calendar.date(from: DateComponents(year: year, month: 1, day: 1))!
            let days =
                calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: newYear).day ?? 0
            countdown = "\(days) \(days == 1 ? "day" : "days") to go"
        }

        let data = WishStore.defaults.data(forKey: WishStore.key) ?? Data("[]".utf8)
        let wishes = (try? JSONDecoder().decode([Wish].self, from: data)) ?? []
        let open = wishes.filter { $0.done != true }.map(\.text)
        return WishEntry(
            date: date, year: year, countdown: countdown, total: wishes.count,
            cameTrue: wishes.count - open.count, open: open)
    }

    static let sample = WishEntry(
        date: .now, year: 2027, countdown: "10 days to go", total: 5, cameTrue: 2,
        open: ["A weekend by the sea", "Learn to bake bread", "Read 12 books"])
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> WishEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping (WishEntry) -> Void) {
        completion(context.isPreview ? .sample : .load(at: .now))
    }

    // The countdown changes at midnight, so redraw then.
    func getTimeline(in context: Context, completion: @escaping (Timeline<WishEntry>) -> Void) {
        let calendar = Calendar.current
        let midnight = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: .now))!
        completion(Timeline(entries: [.load(at: .now)], policy: .after(midnight)))
    }
}

struct WishlistWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: WishEntry

    private var shown: Int {
        switch family {
        case .systemSmall: 1
        case .systemMedium: 3
        default: 8
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("New Year \(String(entry.year))")
                .font(.system(.headline, design: .serif).italic().bold())
                .foregroundStyle(paper)
            Text(entry.countdown)
                .font(.caption.bold())
                .padding(.horizontal, 8)
                .padding(.vertical, 3)
                .background(red, in: Capsule())
                .foregroundStyle(.white)
            Text(entry.progress)
                .font(.caption)
                .foregroundStyle(muted)
            ForEach(Array(entry.open.prefix(shown).enumerated()), id: \.offset) { _, wish in
                Text("• \(wish)")
                    .font(.callout)
                    .foregroundStyle(paper)
                    .lineLimit(1)
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .containerBackground(night, for: .widget)
    }
}

@main
struct WishlistWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "WishlistWidget", provider: Provider()) { entry in
            WishlistWidgetView(entry: entry)
        }
        .configurationDisplayName("New Year Wishlist")
        .description("Your countdown and the wishes still to come true.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
