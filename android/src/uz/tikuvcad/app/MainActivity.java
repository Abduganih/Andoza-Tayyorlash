package uz.tikuvcad.app;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient.FileChooserParams;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
public class MainActivity extends Activity {
 private WebView wv;
 private ValueCallback<Uri[]> fileCallback;
 private Uri lastPickedUri;
 private static final int FILE_CHOOSER_REQUEST=4107;
 @Override protected void onCreate(Bundle b){super.onCreate(b);wv=new WebView(this);WebSettings s=wv.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(true);s.setSupportZoom(false);s.setUseWideViewPort(false);s.setLoadWithOverviewMode(false);s.setTextZoom(100);wv.setWebViewClient(new WebViewClient());wv.setWebChromeClient(new WebChromeClient(){
  @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
   if(fileCallback!=null)fileCallback.onReceiveValue(null);
   fileCallback=callback;
   Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);
   intent.addCategory(Intent.CATEGORY_OPENABLE);
   intent.setType("*/*");
   intent.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/svg+xml","application/dxf","application/pdf","application/postscript","application/illustrator","application/json","text/plain","application/octet-stream"});
   intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
   try{startActivityForResult(intent,FILE_CHOOSER_REQUEST);}catch(Exception e){fileCallback=null;callback.onReceiveValue(null);return false;}
   return true;
  }
 });wv.addJavascriptInterface(new Bridge(),"Android");wv.setBackgroundColor(0xFFF6F7F5);setContentView(wv);wv.loadUrl("file:///android_asset/index.html");}
 @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
  super.onActivityResult(requestCode,resultCode,data);
  if(requestCode==FILE_CHOOSER_REQUEST){
   Uri result=(resultCode==RESULT_OK&&data!=null)?data.getData():null;
   if(result!=null){lastPickedUri=result;try{getContentResolver().takePersistableUriPermission(result,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception ignored){}}
   if(fileCallback!=null){fileCallback.onReceiveValue(result==null?null:new Uri[]{result});fileCallback=null;}
  }
 }
 @Override public void onBackPressed(){if(wv!=null&&wv.canGoBack())wv.goBack();else super.onBackPressed();}
 public class Bridge {
  @JavascriptInterface public void openPickedFile(final String mimeOverride){runOnUiThread(new Runnable(){public void run(){try{if(lastPickedUri==null)return;String type=getContentResolver().getType(lastPickedUri);if(mimeOverride!=null&&!mimeOverride.isEmpty())type=mimeOverride;if(type==null)type="application/pdf";Intent i=new Intent(Intent.ACTION_VIEW);i.setDataAndType(lastPickedUri,type);i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);startActivity(Intent.createChooser(i,"Faylni ochish"));}catch(Exception ignored){}}});}
  @JavascriptInterface public void openUrl(final String url){runOnUiThread(new Runnable(){public void run(){try{Intent i=new Intent(Intent.ACTION_VIEW,Uri.parse(url));i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);startActivity(i);}catch(Exception ignored){}}});}
  @JavascriptInterface public String saveSvg(String svg,String name){try{byte[] data=svg.getBytes("UTF-8");if(Build.VERSION.SDK_INT>=29){ContentValues cv=new ContentValues();cv.put(MediaStore.MediaColumns.DISPLAY_NAME,name);cv.put(MediaStore.MediaColumns.MIME_TYPE,"image/svg+xml");cv.put(MediaStore.MediaColumns.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS);Uri u=getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,cv);if(u==null)return null;OutputStream os=getContentResolver().openOutputStream(u);if(os==null)return null;os.write(data);os.close();return "Downloads/"+name;}else{File dir=getExternalFilesDir(null);File f=new File(dir,name);FileOutputStream fo=new FileOutputStream(f);fo.write(data);fo.close();return f.getAbsolutePath();}}catch(Exception e){return null;}}
  @JavascriptInterface public String saveDxf(String dxf,String name){try{byte[] data=dxf.getBytes("UTF-8");if(Build.VERSION.SDK_INT>=29){ContentValues cv=new ContentValues();cv.put(MediaStore.MediaColumns.DISPLAY_NAME,name);cv.put(MediaStore.MediaColumns.MIME_TYPE,"application/dxf");cv.put(MediaStore.MediaColumns.RELATIVE_PATH,Environment.DIRECTORY_DOWNLOADS);Uri u=getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,cv);if(u==null)return null;OutputStream os=getContentResolver().openOutputStream(u);if(os==null)return null;os.write(data);os.close();return "Downloads/"+name;}else{File dir=getExternalFilesDir(null);File f=new File(dir,name);FileOutputStream fo=new FileOutputStream(f);fo.write(data);fo.close();return f.getAbsolutePath();}}catch(Exception e){return null;}}
  @JavascriptInterface public void shareText(final String txt){runOnUiThread(new Runnable(){public void run(){try{Intent i=new Intent(Intent.ACTION_SEND);i.setType("text/plain");i.putExtra(Intent.EXTRA_SUBJECT,"TikuvCAD andoza");i.putExtra(Intent.EXTRA_TEXT,txt);startActivity(Intent.createChooser(i,"Ulashish"));}catch(Exception ignored){}}});}
  @JavascriptInterface public void printPage(){runOnUiThread(new Runnable(){public void run(){try{PrintManager pm=(PrintManager)getSystemService(PRINT_SERVICE);pm.print("TikuvCAD andoza",wv.createPrintDocumentAdapter("TikuvCAD andoza"),null);}catch(Exception ignored){}}});}
 }
}