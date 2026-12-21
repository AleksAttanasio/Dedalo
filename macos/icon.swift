import Cocoa
// Disegna l'icona dell'app: uso `icon <file.png> <lato>`
let n = Int(CommandLine.arguments[2])!, s = CGFloat(n) / 1024
let c = CGContext(data: nil, width: n, height: n, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
c.scaleBy(x: s, y: s)
c.addPath(CGPath(roundedRect: CGRect(x: 100, y: 100, width: 824, height: 824), cornerWidth: 185, cornerHeight: 185, transform: nil))
c.setFillColor(CGColor(srgbRed: 0.478, green: 0.267, blue: 0.941, alpha: 1)); c.fillPath()
let P: [(CGFloat, CGFloat)] = [(4, 20), (4, 4), (20, 4), (20, 20), (9, 20), (9, 9), (15, 9), (15, 15)]
c.addLines(between: P.map { CGPoint(x: 512 + ($0.0 - 12) * 32, y: 512 - ($0.1 - 12) * 32) })
c.setStrokeColor(CGColor(gray: 1, alpha: 1)); c.setLineWidth(76); c.strokePath()
try! NSBitmapImageRep(cgImage: c.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
