// Only the parts of Tencent's CloudBase SDK the app needs (each part registers itself when imported).
import cloudbase from "@cloudbase/js-sdk/app";
import "@cloudbase/js-sdk/auth";
import "@cloudbase/js-sdk/functions";
window.NVCN_SDK = cloudbase;
