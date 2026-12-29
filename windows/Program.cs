using System;
using System.IO;
using System.Text;
using System.Net;
using System.Net.Sockets;
using System.Net.NetworkInformation;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

class Notebook:Form {
 const string Home="https://coni.invalid/index.html";
 readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=16000000};
 readonly WebView2 view=new WebView2 {Dock=DockStyle.Fill};
 TcpListener server;
 TaskCompletionSource<string> pending;
 string challenge;
 CoreWebView2 web=>view.CoreWebView2;
 [STAThread] static void Main(){
  Application.EnableVisualStyles();
  using(var mutex=new System.Threading.Mutex(true,"Local\\ConiNotebook11",out var first)){
   if(first)Application.Run(new Notebook());
   else MessageBox.Show("Coni Notlar is already open. / Coni Notlar zaten açık.");
  }
 }
 Notebook(){
  Text="Coni Notlar 1.1";Width=1090;Height=760;
  Controls.Add(view);Shown+=Start;FormClosing+=(s,e)=>Stop();
  Resize+=(s,e)=>{if(WindowState==FormWindowState.Minimized&&web!=null){Stop();web.Reload();}};
  Microsoft.Win32.SystemEvents.SessionSwitch+=(s,e)=>{if(e.Reason==Microsoft.Win32.SessionSwitchReason.SessionLock)BeginInvoke((Action)(()=>{Stop();web?.Reload();}));};
 }
 async void Start(object sender,EventArgs args){
  try{
   string path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ConiNotlar11");
   var env=await CoreWebView2Environment.CreateAsync(null,path);
   await view.EnsureCoreWebView2Async(env);
   web.Settings.AreDevToolsEnabled=false;
   web.Settings.AreDefaultContextMenusEnabled=false;
   web.NewWindowRequested+=(s,e)=>e.Handled=true;
   web.NavigationStarting+=(s,e)=>{e.Cancel=e.Uri!=Home;if(!e.Cancel)Stop();};
   web.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
   web.WebResourceRequested+=(s,e)=>{
    bool home=e.Request.Uri==Home;
    e.Response=env.CreateWebResourceResponse(home?typeof(Notebook).Assembly.GetManifestResourceStream("notebook"):Stream.Null,home?200:403,home?"OK":"Forbidden","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
   };
   web.WebMessageReceived+=MessageReceived;
   await web.AddScriptToExecuteOnDocumentCreatedAsync(@"if(location.href==='https://coni.invalid/index.html'){
    const post=(...a)=>chrome.webview.postMessage(JSON.stringify(a));
    window.Coni={reload:()=>location.reload(),save:(n,b)=>post('save',n,b),choose:()=>post('choose'),
      listen:on=>post('listen',on?'1':'0'),reply:(c,p)=>post('reply',c,p)};
   }");
   web.Navigate(Home);
  }catch(Exception ex){MessageBox.Show("Microsoft Edge WebView2 Runtime required. / WebView2 gerekli.\n"+ex.Message);Close();}
 }
 void Emit(string name,params string[] args){
  if(!IsDisposed&&web!=null&&web.Source==Home)
   _=web.ExecuteScriptAsync("window."+name+"("+string.Join(",",args.Select(a=>json.Serialize(a)))+")");
 }
 void MessageReceived(object sender,CoreWebView2WebMessageReceivedEventArgs e){
  if(e.Source!=Home)return;
  var a=json.Deserialize<string[]>(e.TryGetWebMessageAsString());
  switch(a[0]){
   case "reply":if(challenge==a[1])pending?.TrySetResult(a[2]);break;
   case "listen":if(a[1]=="1")Listen();else Stop();break;
   case "choose":
    try{
     using(var open=new OpenFileDialog{Filter="Coni|*.coni;*.html|All|*.*"}){
      if(open.ShowDialog(this)!=DialogResult.OK){Emit("coniCancel");return;}
      if(new FileInfo(open.FileName).Length>8388608)throw new IOException();
      var b=File.ReadAllBytes(open.FileName);
      _=web.ExecuteScriptAsync("window.coniRead('"+Convert.ToBase64String(b)+"',true)");
     }
    }catch{Emit("coniCancel");MessageBox.Show("Cannot read file / Dosya okunamadı");}
    break;
   case "save":
    int status=0;
    try{
     string ext=a[1].EndsWith(".txt")?"txt":"coni";
     using(var save=new SaveFileDialog{Filter=ext+"|*."+ext,FileName=Path.GetFileName(a[1]),DefaultExt=ext}){
      if(save.ShowDialog(this)==DialogResult.OK){
       File.WriteAllText(save.FileName,a[2],new UTF8Encoding(false));status=1;
      }
     }
    }catch{status=-1;}
    _=web.ExecuteScriptAsync("window.coniSaved("+status+")");break;
  }
 }
 static bool Private(IPAddress a){
  var b=a.GetAddressBytes();
  return b.Length==4&&(b[0]==10||b[0]==192&&b[1]==168||b[0]==172&&b[1]>=16&&b[1]<=31);
 }
 void Stop(){
  server?.Stop();server=null;pending?.TrySetCanceled();
 }
 static async Task Write(NetworkStream stream,string text){
  byte[] bytes=Encoding.ASCII.GetBytes(text);
  byte[] size=BitConverter.GetBytes(IPAddress.HostToNetworkOrder(bytes.Length));
  await stream.WriteAsync(size,0,4);await stream.WriteAsync(bytes,0,bytes.Length);
 }
 static async Task<byte[]> Read(NetworkStream stream,int n){
  if(n<1||n>7000000)throw new IOException();
  var data=new byte[n];
  for(int i=0;i<n;){
   int got=await stream.ReadAsync(data,i,n-i);if(got==0)throw new IOException();i+=got;
  }
  return data;
 }
 async void Listen(){
  try{
   var ips=NetworkInterface.GetAllNetworkInterfaces().Where(i=>i.OperationalStatus==OperationalStatus.Up)
    .SelectMany(i=>i.GetIPProperties().UnicastAddresses).Select(u=>u.Address).Where(Private).Distinct().ToArray();
   if(ips.Length==0){Stop();Emit("coniAddress","");return;}
   Emit("coniAddress",string.Join(" / ",ips.Select(i=>i.ToString())));
   if(server!=null)return;
   var listener=new TcpListener(IPAddress.Any,41387);
   listener.Start(3);server=listener;
   while(listener==server){
    using(var client=await listener.AcceptTcpClientAsync()){
     if(!Private(((IPEndPoint)client.Client.RemoteEndPoint).Address))continue;
     using(var timeout=new System.Threading.Timer(_=>client.Close(),null,12000,-1)){
      try{
       var stream=client.GetStream();
       string id=Guid.NewGuid().ToString("N");
       await Write(stream,id);
       int size=IPAddress.NetworkToHostOrder(BitConverter.ToInt32(await Read(stream,4),0));
       var packet=Encoding.ASCII.GetString(await Read(stream,size));
       if(server!=listener)break;
       challenge=id;
       var wait=pending=new TaskCompletionSource<string>(TaskCreationOptions.RunContinuationsAsynchronously);
       Emit("coniIncoming",id,packet);
       if(await Task.WhenAny(wait.Task,Task.Delay(8000))==wait.Task){
        string response=await wait.Task;
        if(!string.IsNullOrEmpty(response))await Write(stream,response);
       }
      }catch(Exception){/* dropped connection: the next interval retries */}
     }
    }
   }
  }catch(Exception){if(server!=null&&server.Server!=null&&!server.Server.IsBound){Stop();Emit("coniSyncFailed");}else if(server==null&&!IsDisposed)Emit("coniAddress","");}
 }
}
