using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Dedalo
{
    static class Program
    {
        /// Mappe salvate, componenti di WebView2 e posizione della finestra.
        public static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Dedalo");

        /// Lingua degli avvisi: quella del sistema finché l'editor non comunica la propria.
        public static string Lang = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "it" ? "it" : "en";
        public static string Tr(string it, string en) => Lang == "it" ? it : en;

        public static byte[] Resource(string name)
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            {
                if (s == null) return null;
                var m = new MemoryStream(); s.CopyTo(m); return m.ToArray();
            }
        }

        [STAThread]
        static void Main()
        {
            // Le librerie di WebView2 sono incorporate: vanno collegate prima di usare qualsiasi loro tipo.
            AppDomain.CurrentDomain.AssemblyResolve += (o, e) =>
            {
                var b = Resource("lib/" + new AssemblyName(e.Name).Name + ".dll");
                return b == null ? null : Assembly.Load(b);
            };
            // Una sola istanza: due finestre scriverebbero sulle stesse mappe salvate.
            using (var one = new Mutex(true, @"Local\Dedalo.MapEditor", out var first))
            {
                if (first) Run(); else ShowOther();
            }
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        static void Run()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainWindow());
        }

        static void ShowOther()
        {
            var me = Process.GetCurrentProcess();
            var p = Process.GetProcessesByName(me.ProcessName).FirstOrDefault(x => x.Id != me.Id && x.MainWindowHandle != IntPtr.Zero);
            if (p == null) return;
            if (IsIconic(p.MainWindowHandle)) ShowWindow(p.MainWindowHandle, 9);
            SetForegroundWindow(p.MainWindowHandle);
        }
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    }

    sealed class MainWindow : Form
    {
        /// Un'origine fissa mantiene stabili le mappe salvate. Il dominio .invalid non esiste in rete.
        const string Origin = "https://dedalo.invalid/";
        static readonly string Placement = Path.Combine(Program.Data, "finestra.txt");
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Black };

        public MainWindow()
        {
            Text = "Dedalo"; BackColor = Color.Black;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            var k = DeviceDpi / 96f; MinimumSize = new Size((int)(776 * k), (int)(600 * k));
            var area = Screen.PrimaryScreen.WorkingArea;
            Size = new Size(Math.Min((int)(1440 * k), area.Width), Math.Min((int)(900 * k), area.Height));
            StartPosition = FormStartPosition.CenterScreen;
            RestorePlacement();
            Controls.Add(web);
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            int on = 1; DwmSetWindowAttribute(Handle, 20, ref on, 4); // barra del titolo scura
        }
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int value, int size);

        protected override async void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            try
            {
                Directory.CreateDirectory(Program.Data);
                CoreWebView2Environment.SetLoaderDllFolderPath(ExtractLoader());
                var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "WebView2"));
                await web.EnsureCoreWebView2Async(env);
                var c = web.CoreWebView2;
                c.Settings.AreBrowserAcceleratorKeysEnabled = false; // F5, Ctrl+P e simili non servono all'editor
                c.Settings.IsZoomControlEnabled = false;
                c.Settings.IsStatusBarEnabled = false;
                c.Settings.AreDevToolsEnabled = false;
                c.AddWebResourceRequestedFilter(Origin + "*", CoreWebView2WebResourceContext.All);
                c.WebResourceRequested += (o, a) => Serve(env, a);
                // Solo le pagine dell'editor; i file generati passano dalla finestra di salvataggio.
                c.NavigationStarting += (o, a) => a.Cancel = !a.Uri.StartsWith(Origin, StringComparison.Ordinal);
                c.WebMessageReceived += (o, a) => { var m = a.TryGetWebMessageAsString(); if (m != null && m.StartsWith("lang:", StringComparison.Ordinal)) Program.Lang = m.Substring(5); };
                c.NewWindowRequested += (o, a) => a.Handled = true;
                c.DownloadStarting += SaveDownload;
                c.Navigate(Origin);
                web.Focus();
            }
            catch (WebView2RuntimeNotFoundException)
            {
                var r = MessageBox.Show(this, Program.Tr("Dedalo usa Microsoft Edge WebView2, che su questo computer non è installato.\n\nAprire la pagina di Microsoft per scaricarlo?", "Dedalo uses Microsoft Edge WebView2, which is not installed on this computer.\n\nOpen the Microsoft page to download it?"), "Dedalo", MessageBoxButtons.YesNo, MessageBoxIcon.Information);
                if (r == DialogResult.Yes) Process.Start("https://developer.microsoft.com/microsoft-edge/webview2/#download");
                Close();
            }
            catch (Exception x)
            {
                MessageBox.Show(this, Program.Tr("Avvio non riuscito.", "Dedalo could not start.") + "\n\n" + x.Message, "Dedalo", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            }
        }

        /// WebView2 richiede che la sua libreria nativa sia un file su disco.
        static string ExtractLoader()
        {
            var b = Program.Resource("lib/WebView2Loader.dll");
            var dir = Path.Combine(Program.Data, "lib", typeof(CoreWebView2Environment).Assembly.GetName().Version.ToString());
            var file = Path.Combine(dir, "WebView2Loader.dll");
            if (!File.Exists(file) || !File.ReadAllBytes(file).SequenceEqual(b)) { Directory.CreateDirectory(dir); File.WriteAllBytes(file, b); }
            return dir;
        }

        static void Serve(CoreWebView2Environment env, CoreWebView2WebResourceRequestedEventArgs a)
        {
            var path = new Uri(a.Request.Uri).AbsolutePath.TrimStart('/'); if (path == "") path = "index.html";
            var b = Program.Resource("web/" + path); var ext = Path.GetExtension(path);
            var mime = ext == ".html" ? "text/html" : ext == ".css" ? "text/css" : ext == ".js" ? "text/javascript" : "application/octet-stream";
            a.Response = b == null
                ? env.CreateWebResourceResponse(null, 404, "Not Found", "")
                : env.CreateWebResourceResponse(new MemoryStream(b), 200, "OK", "Content-Type: " + mime + "; charset=utf-8\r\nCache-Control: no-store");
        }

        void SaveDownload(object sender, CoreWebView2DownloadStartingEventArgs a)
        {
            a.Handled = true; var wait = a.GetDeferral();
            // Fuori dall'evento: una finestra modale al suo interno bloccherebbe WebView2.
            BeginInvoke((Action)(() =>
            {
                using (wait)
                using (var d = new SaveFileDialog { FileName = Path.GetFileName(a.ResultFilePath), OverwritePrompt = true })
                {
                    var ext = Path.GetExtension(d.FileName).TrimStart('.');
                    d.Filter = (ext == "json" ? Program.Tr("Mappa di Dedalo", "Dedalo map") : ext == "png" ? Program.Tr("Immagine PNG", "PNG image") : ext == "zip" ? Program.Tr("Pacchetto ZIP", "ZIP package") : "File") + "|*." + (ext == "" ? "*" : ext);
                    if (d.ShowDialog(this) != DialogResult.OK) { a.Cancel = true; return; }
                    a.ResultFilePath = d.FileName;
                    a.DownloadOperation.StateChanged += (o, _) =>
                    {
                        if (a.DownloadOperation.State != CoreWebView2DownloadState.Interrupted) return;
                        var why = a.DownloadOperation.InterruptReason;
                        if (why != CoreWebView2DownloadInterruptReason.UserCanceled)
                            BeginInvoke((Action)(() => MessageBox.Show(this, Program.Tr("Salvataggio non riuscito", "Could not save the file") + " (" + why + ").", "Dedalo", MessageBoxButtons.OK, MessageBoxIcon.Error)));
                    };
                }
            }));
        }

        void RestorePlacement()
        {
            try
            {
                var v = File.ReadAllText(Placement).Split(' ').Select(int.Parse).ToArray();
                var r = new Rectangle(v[0], v[1], v[2], v[3]);
                if (!Screen.AllScreens.Any(s => { var i = Rectangle.Intersect(s.WorkingArea, r); return i.Width > 200 && i.Height > 100; })) return;
                StartPosition = FormStartPosition.Manual; Bounds = r; if (v[4] == 1) WindowState = FormWindowState.Maximized;
            }
            catch { /* primo avvio o file illeggibile: posizione predefinita */ }
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            var r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            try { File.WriteAllText(Placement, $"{r.X} {r.Y} {r.Width} {r.Height} {(WindowState == FormWindowState.Maximized ? 1 : 0)}"); } catch { /* non essenziale */ }
            base.OnFormClosing(e);
        }
    }
}
