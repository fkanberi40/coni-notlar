package tr.coni.notlar;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;

public final class Main extends Activity {
    private static final String HOME="https://appassets.androidplatform.net/index.html";
    private static final int PICK=101, SAVE=102;
    private WebView web;
    private String page;
    private boolean locked=false, picker=false, ready=false;
    private byte[] outgoing;
    private final ExecutorService io=Executors.newSingleThreadExecutor();

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        web=new WebView(this);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        web.setBackgroundColor(0xfff6f5fb);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req){
                return !HOME.equals(req.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
                if(req.isForMainFrame()&&HOME.equals(req.getUrl().toString())&&"GET".equals(req.getMethod())){
                    try {return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageCommitVisible(WebView w,String url){
                if(HOME.equals(url)&&!locked){ready=true;w.setVisibility(View.VISIBLE);}
            }
            @Override public boolean onRenderProcessGone(WebView w,RenderProcessGoneDetail d){
                recreate();return true;
            }
        });
        web.addJavascriptInterface(new Documents(),"Coni");
        setContentView(web);
        loadNotebook();
    }
    private void loadNotebook(){
        if(page==null){
            try(InputStream in=getAssets().open("index.html")){
                ByteArrayOutputStream out=new ByteArrayOutputStream();
                byte[] buffer=new byte[16384];
                int n;
                while((n=in.read(buffer))!=-1)out.write(buffer,0,n);
                page=out.toString("UTF-8");
            }catch(IOException e){Toast.makeText(this,"Uygulama dosyası açılamadı.",Toast.LENGTH_LONG).show();return;}
        }
        web.loadDataWithBaseURL(HOME,page,"text/html","UTF-8",HOME);
    }
    private void js(String script){
        if(web!=null&&!locked)web.evaluateJavascript(script,null);
    }
    private void failOpen(){
        js("window.coniCancel && window.coniCancel()");
        Toast.makeText(this,"Yedek okunamadı. En fazla 8 MB boyutunda bir dosya seç.",Toast.LENGTH_LONG).show();
    }
    private void startPicker(Intent intent,int id){
        if(web==null||locked||picker||!HOME.equals(web.getUrl()))return;
        picker=true;
        try{startActivityForResult(intent.addCategory(Intent.CATEGORY_OPENABLE),id);}
        catch(Exception e){
            picker=false;outgoing=null;
            if(id==PICK)failOpen();else js("window.coniSaved(-1)");
        }
    }
    public final class Documents {
        @JavascriptInterface public void reload(){
            runOnUiThread(()->{if(web!=null&&!locked&&!picker)loadNotebook();});
        }
        @JavascriptInterface public void choose(){
            runOnUiThread(()->startPicker(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"),PICK));
        }
        @JavascriptInterface public void save(String name,String content){
            if(name==null||content==null)return;
            final boolean plain=name.endsWith(".txt");
            runOnUiThread(()->{
                if(locked||picker||web==null)return;
                if((!plain&&!name.endsWith(".coni"))||name.length()>100||content.length()>6000000){
                    js("window.coniSaved(-1)");return;
                }
                outgoing=content.getBytes(StandardCharsets.UTF_8);
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(plain?"text/plain":"application/octet-stream");
                i.putExtra(Intent.EXTRA_TITLE,name.replace('/','_').replace('\\','_'));
                startPicker(i,SAVE);
            });
        }
    }
    @Override protected void onActivityResult(int id,int status,Intent intent){
        super.onActivityResult(id,status,intent);
        if(!picker||(id!=PICK&&id!=SAVE))return;
        picker=false;
        Uri uri=status==RESULT_OK&&intent!=null?intent.getData():null;
        final byte[] bytes=outgoing;
        outgoing=null;
        if(uri==null||!"content".equals(uri.getScheme())){
            js(id==PICK?"window.coniCancel()":"window.coniSaved(0)");return;
        }
        if(id==SAVE){
            io.execute(()->{
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                    if(out==null||bytes==null)throw new IOException();
                    out.write(bytes);
                }catch(Exception e){runOnUiThread(()->js("window.coniSaved(-1)"));return;}
                runOnUiThread(()->js("window.coniSaved(1)"));
            });
        }else{
            io.execute(()->{
                try(InputStream in=getContentResolver().openInputStream(uri)){
                    if(in==null)throw new IOException();
                    ByteArrayOutputStream out=new ByteArrayOutputStream();
                    byte[] buffer=new byte[32768];
                    int n;
                    while((n=in.read(buffer))!=-1){
                        if(out.size()+n>8388608)throw new IOException();
                        out.write(buffer,0,n);
                    }
                    byte[] data=out.toByteArray();
                    if(data.length==0)throw new IOException();
                    for(int pos=0;pos<data.length;pos+=49152){
                        int len=Math.min(49152,data.length-pos);
                        String enc=Base64.encodeToString(data,pos,len,Base64.NO_WRAP);
                        boolean last=pos+len==data.length;
                        runOnUiThread(()->js("window.coniRead && window.coniRead('"+enc+"',"+last+")"));
                    }
                }catch(Exception e){runOnUiThread(Main.this::failOpen);}
            });
        }
    }
    @Override public void onBackPressed(){
        if(!ready||locked){moveTaskToBack(true);return;}
        web.evaluateJavascript("window.coniBack && window.coniBack()",answer->{
            if(!"true".equals(answer)&&!isFinishing())moveTaskToBack(true);
        });
    }
    @Override protected void onStop(){
        if(!picker&&web!=null){
            js("window.dispatchEvent(new Event('pagehide'))");
            locked=true;ready=false;web.setVisibility(View.INVISIBLE);
        }
        super.onStop();
    }
    @Override protected void onStart(){
        super.onStart();
        if(locked&&web!=null){
            locked=false;
            loadNotebook();
        }
    }
    @Override protected void onDestroy(){
        io.shutdown();
        if(web!=null){
            web.removeJavascriptInterface("Coni");
            ((android.view.ViewGroup)web.getParent()).removeView(web);
            web.destroy();web=null;
        }
        super.onDestroy();
    }
}
