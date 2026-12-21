import Cocoa
import simd
// Disegna l'icona dell'app: i muri di un labirinto a forma di D, in 3D, su un piano viola.
// Uso: `icon <cartella.iconset>` crea i PNG per Mac; `icon <file.ico>` crea l'icona per Windows.
typealias V2 = SIMD2<Float>; typealias V3 = SIMD3<Float>

// Il piano usa la griglia 24 × 24 del logo, con y verso il basso; z è l'altezza.
let half: Float = 1.12, tall: Float = 2.9, bevel: Float = 0.14, center = V2(12, 12)
let eye = V3(14.5, 32, 27) // il punto di vista sta davanti, un po' a destra: la cima dei muri resta una D non deformata
let sun = simd_normalize(V3(-0.55, -0.42, 0.95))

func box(_ p: V2, _ a: V2, _ b: V2) -> Float {
    let q = simd_abs(p - (a + b) / 2) - (b - a) / 2
    return simd_length(simd_max(q, .zero)) + min(max(q.x, q.y), 0)
}
/// Mezzo anello a destra del centro: la pancia della D. I tratti dritti lo superano di poco, così la giunzione non si vede.
func bowl(_ p: V2, _ r: Float, _ quarter: Bool) -> Float {
    let q = p - center, d = max(abs(simd_length(q) - r) - half, -q.x - 0.4)
    return quarter ? max(d, q.y - 0.4) : d
}
/// Il percorso è quello del logo: a sinistra, in alto, la pancia, in basso, poi il muro interno che si ferma al centro.
func plan(_ p: V2) -> Float {
    let h = half
    func wall(_ x0: Float, _ y0: Float, _ x1: Float, _ y1: Float) -> Float { box(p, V2(x0, y0), V2(x1, y1)) }
    return [wall(4 - h, 4 - h, 4 + h, 20 + h), wall(4 - h, 4 - h, 12.4, 4 + h), bowl(p, 8, false), wall(9 - h, 20 - h, 12.4, 20 + h),
            wall(9 - h, 9 - h, 9 + h, 20 + h), wall(9 - h, 9 - h, 12.4, 9 + h), bowl(p, 3, true), wall(15 - h, 11.6, 15 + h, 14.2)].min()!
}
func walls(_ p: V3) -> Float {
    let d = V2(plan(V2(p.x, p.y)) + bevel, abs(p.z - tall / 2) - tall / 2 + bevel)
    return simd_length(simd_max(d, .zero)) + min(max(d.x, d.y), 0) - bevel
}
func normal(_ p: V3) -> V3 {
    let e: Float = 0.004
    return simd_normalize(V3(walls(p + V3(e, 0, 0)) - walls(p - V3(e, 0, 0)), walls(p + V3(0, e, 0)) - walls(p - V3(0, e, 0)), walls(p + V3(0, 0, e)) - walls(p - V3(0, 0, e))))
}
func shadow(_ p: V3) -> Float {
    var t: Float = 0.06, s: Float = 1
    while t < 9 && p.z + sun.z * t < tall + 0.1 { let d = walls(p + sun * t); if d < 0.002 { return 0 }; s = min(s, 9 * d / t); t += max(d, 0.03) }
    return s * s * (3 - 2 * s)
}
func occlusion(_ p: V3, _ n: V3) -> Float {
    var o: Float = 0; for i in 1...5 { let h = Float(i) * 0.32; o += max(0, h - min(walls(p + n * h), p.z + n.z * h)) / Float(1 << i) }
    return max(0, 1 - 1.1 * o)
}
func linear(_ r: Float, _ g: Float, _ b: Float) -> V3 { V3(powf(r, 2.2), powf(g, 2.2), powf(b, 2.2)) }
let violet = linear(0.478, 0.267, 0.941), white = V3(repeating: 0.97)

func color(_ x: Float, _ y: Float) -> V3 {
    let floor = V3(x, y, 0), far = simd_length(floor - eye), ray = (floor - eye) / far
    var t = (eye.z - tall - 0.05) / -ray.z
    while t < far { let d = walls(eye + ray * t); if d < 0.003 { break }; t += d }
    let hit = t < far, p = hit ? eye + ray * t : floor, n = hit ? normal(p) : V3(0, 0, 1)
    let light = max(0, simd_dot(n, sun)) * shadow(p + n * 0.02), ao = occlusion(p, n)
    if !hit { return violet * (1 + (12 - y) * 0.012) * (0.36 + 0.64 * light / sun.z) * (0.45 + 0.55 * ao) }
    // Luce del cielo dall'alto e riflesso viola del piano sui fianchi.
    let sky = V3(0.62, 0.58, 0.86) * (0.42 + 0.3 * n.z), bounce = violet * (0.55 * (1 - n.z) * (1 - 0.5 * p.z / tall))
    return simd_min(white * (V3(repeating: 0.66) * light + (sky + bounce) * (0.35 + 0.65 * ao)), V3(repeating: 1))
}

func context(_ n: Int) -> CGContext {
    CGContext(data: nil, width: n, height: n, bitsPerComponent: 8, bytesPerRow: n * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
}
/// Il quadrato visibile è largo 824 su 1024, come nelle icone di macOS.
let side = 2048, scene: CGImage = {
    let c = context(side), px = c.data!.assumingMemoryBound(to: UInt8.self)
    DispatchQueue.concurrentPerform(iterations: side) { j in
        for i in 0..<side {
            let k = 1024 / Float(side) / 27.5, v = color(12 + (Float(i) + 0.5 - Float(side) / 2) * k, 11.1 + (Float(j) + 0.5 - Float(side) / 2) * k), o = (j * side + i) * 4
            for a in 0..<3 { px[o + a] = UInt8(powf(min(max(v[a], 0), 1), 1 / 2.2) * 255 + 0.5) }; px[o + 3] = 255
        }
    }
    return c.makeImage()!
}()
func png(_ n: Int, margin: CGFloat) -> Data {
    let c = context(n), s = CGFloat(n) / 1024, r = CGRect(x: margin, y: margin, width: 1024 - margin * 2, height: 1024 - margin * 2), z = r.width / 824
    c.scaleBy(x: s, y: s); c.interpolationQuality = .high
    c.addPath(CGPath(roundedRect: r, cornerWidth: 185 * z, cornerHeight: 185 * z, transform: nil)); c.clip()
    c.draw(scene, in: CGRect(x: 512 - 512 * z, y: 512 - 512 * z, width: 1024 * z, height: 1024 * z))
    return NSBitmapImageRep(cgImage: c.makeImage()!).representation(using: .png, properties: [:])!
}

let out = URL(fileURLWithPath: CommandLine.arguments[1])
if out.pathExtension == "ico" {
    let sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256], images = sizes.map { png($0, margin: 24) }
    var d = Data(), at = 6 + 16 * sizes.count
    func u16(_ v: Int) { d.append(contentsOf: [UInt8(v & 255), UInt8(v >> 8 & 255)]) }
    u16(0); u16(1); u16(sizes.count)
    for (n, i) in zip(sizes, images) { d.append(contentsOf: [UInt8(n & 255), UInt8(n & 255), 0, 0]); u16(1); u16(32); u16(i.count & 65535); u16(i.count >> 16); u16(at & 65535); u16(at >> 16); at += i.count }
    images.forEach { d.append($0) }; try! d.write(to: out)
} else {
    try! FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)
    for n in [16, 32, 128, 256, 512] { for (k, s) in [(1, ""), (2, "@2x")] { try! png(n * k, margin: 100).write(to: out.appendingPathComponent("icon_\(n)x\(n)\(s).png")) } }
}
