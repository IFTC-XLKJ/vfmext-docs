/**
 * VFManager 扩展运行时全局 API 类型声明
 *
 * 适用于扩展脚本（由 Rhino 引擎在共享作用域中直接求值，非 ES 模块环境）。
 * 在扩展工程中将本文件加入 tsconfig 的 include/typeRoots 即可获得代码补全与类型检查。
 *
 * 运行时可用的全局成员：
 * - 事件注册：onStart / onStop / onActivityChange
 * - 日志输出：console.log / info / warn / error（转发到应用「扩展调试」页）
 * - 设置读写：Settings.get / set / reset（对应 manifest.json 中声明的 settings）
 * - 权限查询：Permissions.has / list / request
 * - 文件读写：readFile / writeFile（共享存储）
 * - 界面工具：context / getActivity / runOnUiThread / findViewById / loadUI
 * - Shizuku：isShizukuConnected / requestShizuku / execShell
 * - JVM 互操作：Packages / importClass / importPackage / JavaAdapter
 *   （可直接引用宿主内置的 okhttp3.* / okio.* 等类）
 *
 * 类型来源与约定：
 * - Android 平台类型以 compileSdk 37（android.jar）公开 API 为准；
 *   androidx.activity 1.13.0 / androidx.core 1.19.1；Compose BOM 2026.02.01。
 *   参考文档：https://developer.android.google.cn/reference/packages 、
 *   https://developer.android.google.cn/jetpack/androidx/explorer
 * - Rhino 会把 Java 对象包装为脚本对象：除 getXxx()/setXxx() 方法名外，
 *   还暴露对应的短属性名（如 context.packageName 等价于 context.getPackageName()）；
 *   本文件统一按 Android 文档中的规范方法名声明，短属性可经索引签名访问。
 * - 注意：Rhino 默认开启 javaPrimitiveWrap，Java String 返回值在脚本里是包装对象，
 *   直接 === 比较可能为 false；建议用 String(x) 或字符串拼接后再比较。
 *   本文件仍按惯例将 Java String 标注为 string。
 *
 * 使用建议（tsconfig）：扩展运行在 Rhino（无 DOM），建议不启用 dom 库，
 * 否则全局 `Permissions` 会与 lib.dom 中 Web Authentication API 的同名变量类型冲突
 * （TypeScript 不允许两个同名 var 类型不同）。示例：
 *   {
 *     "compilerOptions": { "target": "ES2020", "lib": ["ES2020"], "strict": true },
 *     "include": ["src", "本文件所在目录"]
 *   }
 * 也可在脚本头部用 /// <reference path=".../vfm.d.ts" /> 单独引入。
 */

/* ------------------------------------------------------------------ */
/* 事件                                                                */
/* ------------------------------------------------------------------ */

/**
 * 生命周期事件回调参数。
 */
interface ExtContext {
    /** 当前前台 Activity 的简单类名，如 "MainActivity"；无前台 Activity 时为空串 */
    readonly activity: string;
    /** 当前前台 Activity 的完整类名，如 "cn.iftc.vfmanager.MainActivity" */
    readonly activityClass: string;
    /** 宿主应用包名，固定为 "cn.iftc.vfmanager" */
    readonly packageName: string;
    /** 当前扩展的显示名（manifest.json 中的 name） */
    readonly extension: string;
}

/** 事件回调：随事件触发被逐个调用，可抛出的异常会被记录到调试日志 */
type ExtEventHandler = (ctx: ExtContext) => void;

/**
 * 注册「启动」回调。
 * 应用启动、启用扩展并加载成功后触发；可多次调用以注册多个回调（按注册顺序执行）。
 */
declare function onStart(handler: ExtEventHandler): void;

/**
 * 注册「停止」回调。
 * 应用退出（最后一个 Activity 销毁）或扩展被禁用/卸载时触发。
 */
declare function onStop(handler: ExtEventHandler): void;

/**
 * 注册「界面切换」回调。
 * 每次 Activity 进入 resumed 状态（首次启动、返回、跳转等）都会触发。
 */
declare function onActivityChange(handler: ExtEventHandler): void;

/* ------------------------------------------------------------------ */
/* 日志                                                                */
/* ------------------------------------------------------------------ */

/**
 * console 由运行时注入（等价于浏览器 console 的四个级别方法）：
 *   console.log/info/warn/error(...args)
 * 参数会被逐个转为字符串后按空格连接输出。
 * 注意：本文件不重复声明 console 全局变量，以免与 TypeScript 内置 lib 冲突；
 * 若 IDE 未提示，确认 tsconfig 的 lib 包含 "dom" 或手动引用本文件。
 */

/* ------------------------------------------------------------------ */
/* 设置                                                                */
/* ------------------------------------------------------------------ */

/** Settings.set 接受的值类型（对应 manifest.json 中 settings 的 type） */
type VfmSettingValue = string | number | boolean;

/**
 * 扩展设置存取（全局对象，注意首字母大写）。
 * 键名需与 manifest.json 的 settings 声明一致；
 * 读取时若从未设置则回落到 manifest 中的 default，仍无则为 null。
 */
declare var Settings: {
    /**
     * 读取设置项。
     * @param key manifest.json 中声明的设置键名
     * @returns 按声明类型解析后的值；未声明或不可用时返回 null
     */
    get(key: string): VfmSettingValue | null;

    /**
     * 写入设置项（持久化保存，重启后仍在）。
     * @param key manifest.json 中声明的设置键名
     * @param value 值；switch 用 boolean，number 用数值，其余用字符串
     */
    set(key: string, value: VfmSettingValue): void;

    /** 清除已设置的值，使其回落到 manifest 中的 default */
    reset(key: string): void;
};

/* ------------------------------------------------------------------ */
/* 权限                                                                */
/* ------------------------------------------------------------------ */

/**
 * 权限管理（全局对象，注意首字母大写）。
 * 扩展可在 manifest.json 的 permissions 中声明所需权限；
 * 未声明的权限在运行时会被拒绝，且部分能力需用户在设置中启用后才可用。
 */
declare var Permissions: {
    /**
     * 判断某项权限当前是否已授予（含用户手动启用状态）。
     * @param name 权限名，取值大小写不敏感
     * @returns 已授予返回 true；未声明/未知/被禁用返回 false
     */
    has(name: string): boolean;

    /**
     * 列出本扩展声明并被授予的权限。
     * @returns 标准权限名数组（如 ["INTERNET"]）
     */
    list(): string[];

    /**
     * 请求授予某项权限：弹系统对话框由用户选择允许或拒绝。
     * 若该权限未在 manifest.json 声明、未被用户预先启用或请求失败，回调收到 false。
     * @param name 权限名
     * @param callback 结果回调，参数为是否授予
     */
    request(name: string, callback: (granted: boolean) => void): void;
};

/* ------------------------------------------------------------------ */
/* 文件                                                                */
/* ------------------------------------------------------------------ */

/**
 * 读取共享存储中的文本文件（受 READ_FILE 权限约束）。
 *
 * 仅允许读取 /storage/emulated/0、/sdcard、/mnt/sdcard 范围内且不在
 * 应用私有目录下的路径；越界或无权限时返回 null（并记录警告日志）。
 * @param path 绝对路径，或相对于当前扩展目录的相对路径
 * @returns 文件文本内容；失败返回 null
 */
declare function readFile(path: string): string | null;

/**
 * 向共享存储写入文本文件（受 WRITE_FILE 权限约束）。
 *
 * 路径范围与 readFile 相同；父目录不存在时会自动创建。
 * @param path 绝对路径，或相对于当前扩展目录的相对路径
 * @param text 要写入的文本内容
 * @returns 成功返回 true；无权限/越界/IO 失败返回 false
 */
declare function writeFile(path: string, text: string): boolean;

/* ------------------------------------------------------------------ */
/* CommonJS 模块（require / exports / module）                          */
/* ------------------------------------------------------------------ */

/**
 * 当前模块的导出对象。其他 JS 文件通过给它的属性赋值或替换 module.exports 导出。
 * 由模块包装器注入，仅在扩展内的 JS 文件中可用。
 */
declare var exports: { [key: string]: any };

/**
 * 当前模块信息；默认导出为 exports 的同一对象，
 * 模块内可整体替换（如 `module.exports = function () {}`）。
 */
declare var module: {
    exports: { [key: string]: any };
    [key: string]: any;
};

/**
 * 加载扩展目录内的 JS / JSON 模块（CommonJS 风格），返回目标模块的 exports。
 *
 * - 仅允许扩展自身目录范围内的相对路径（支持 `./`、`../` 与省略后缀，自动补 `.js` / `/index.js` / `.json`）；
 * - 不支持绝对路径、Node 内置模块与 node_modules；找不到时返回 null（并记录警告日志）。
 * @param request 模块请求，如 "./util"、"../lib/format.js"
 */
declare function require(request: string): any;

/* ------------------------------------------------------------------ */
/* Activity                                                           */
/* ------------------------------------------------------------------ */

/**
 * 获取当前前台 Activity（androidx.activity.ComponentActivity）。
 * 应用退到后台等无前台 Activity 时返回 null。
 * 可直接调用 Activity / Context 的方法（如 getIntent()、finish()、startActivity()），
 * 界面相关操作仍需经由 runOnUiThread 切到主线程。
 */
declare function getActivity(): androidx.activity.ComponentActivity | null;

/* ------------------------------------------------------------------ */
/* 宿主 Context（全局变量 context = android.content.Context）           */
/* ------------------------------------------------------------------ */

/**
 * 宿主应用的 Application Context（由运行时注入的全局变量）。
 *
 * Rhino 会同时暴露短属性名（如 context.packageName 等价于 context.getPackageName()），
 * 未列出的成员可经类上的索引签名访问；类型细节见 android.content.Context。
 */
declare var context: android.content.Context;

/* ------------------------------------------------------------------ */
/* UI 工具                                                             */
/* ------------------------------------------------------------------ */

/**
 * 在主线程执行脚本回调。
 * 所有涉及界面（View）的操作都必须经由本函数切到主线程执行。
 * 需要 UI_UPDATE 权限；未授予时调用会报错并忽略本次回调。
 * @param callback 无参回调；执行异常会被记录到调试日志
 */
declare function runOnUiThread(callback: () => void): void;

/**
 * 按 Android 资源 id 名称查找当前前台 Activity 中的视图。
 * 需要 UI_READ 权限；未授予时返回 null（并记录警告日志）。
 * @param id 资源 id 名（不含 "R.id." 前缀，如 "btn_ok"）
 * @returns 找到的视图对象；不存在、非本应用资源或无权限时返回 null
 */
declare function findViewById<T extends android.view.View = android.view.View>(id: string): T | null;

/**
 * 加载扩展 ui/ 目录下的界面描述文件，构建并返回真实的 Android View。
 * 需要 UI_READ 权限；未授予时返回 null（并记录警告日志）。
 *
 * 节点 `type` 支持：linear（orientation: vertical|horizontal）、frame、scroll、
 * text、button、edit；通用属性 width/height（"100%"/"match_parent"/"wrap_content"/数值 dp）、
 * padding、margin、gravity、name/id；容器可用 children 嵌套；
 * button 的 action 为点击时执行的 JS 代码字符串。
 * @param name 文件名；可带或不带 ".json" 后缀
 * @returns 构建得到的 View（如 LinearLayout / TextView / Button）；文件不存在、解析失败或无权限时返回 null
 */
declare function loadUI(name: string): android.view.View | null;

/* ------------------------------------------------------------------ */
/* Shizuku（ADB 能力）                                                  */
/* ------------------------------------------------------------------ */

/**
 * 判断 Shizuku 当前是否已连接可用（已安装、已授权且特权服务已绑定）。
 * 无需声明权限；建议先调用本函数确认状态，再决定是否调用 requestShizuku。
 * @returns 已连接返回 true；未安装/未启动/未授权或特权服务不可用返回 false
 */
declare function isShizukuConnected(): boolean;

/**
 * 请求连接 Shizuku。
 * - 已连接：立即回调 true；
 * - 未安装：回调 false（不会弹框）；
 * - 已安装但未启动/未授权：自动拉起 Shizuku 的启动/授权流程，
 *   连接成功后回调 true；30 秒内未完成则回调 false。
 *
 * 该方法本身不改变权限授予，只负责建立连接。
 * @param callback 结果回调，形如 function(connected)；可为 null（仅发起请求）
 */
declare function requestShizuku(callback: ((connected: boolean) => void) | null): void;

/**
 * 经 Shizuku 以 ADB（shell/root）身份执行 Shell 命令。
 *
 * 前置条件：manifest.json 的 permissions 已声明 "ADB_SHELL"，且 Shizuku 已连接
 * （未连接时会抛出异常；可先通过 requestShizuku 建立连接）。
 *
 * 每次调用前会弹出对话框：「本次允许 / 始终允许 / 拒绝」。
 * 「始终允许」仅在本次应用进程内有效，重启后需重新弹框确认。
 * 用户选择「拒绝」或未满足前置条件时，会抛出 JavaScript 可捕获的异常。
 *
 * 命令数组的多个元素会按顺序拼接执行（等价于逐行输入 shell）。
 *
 * @example
 * execShell(["ls /sdcard/Android/data"], function (lines) {
 *     console.log(lines.join("\n"));
 * }, function (code) {
 *     console.log("exit=" + code);
 * });
 *
 * @param commands 命令数组，如 ["echo hi", "ls /sdcard"]；也兼容单个命令字符串
 * @param onLines 输出回调（一次性接收全部输出行，参数为字符串数组），可为 null
 * @param onDone 结束回调（接收进程退出码），可为 null
 */
declare function execShell(
    commands: string[] | string,
    onLines?: (lines: string[]) => void,
    onDone?: (exitCode: number) => void
): void;

/* ------------------------------------------------------------------ */
/* Rhino / JVM 互操作                                                   */
/* ------------------------------------------------------------------ */

/**
 * Rhino 的包导航根对象。可链式访问任意 Java 包的类，例如：
 *   var OkHttpClient = Packages.okhttp3.OkHttpClient;
 *   var Intent = Packages.android.content.Intent;
 * 宿主内置了 okhttp3 / okio / kotlin-stdlib 及全部 Android / AndroidX 类。
 */
declare var Packages: {
    java: any;
    javax: any;
    org: any;
    com: any;
    android: any;
    androidx: any;
    okhttp3: any;
    okio: any;
    kotlin: any;
    [pkg: string]: any;
};

/** 将 Java 类导入当前作用域（等价于 Java 的 import），参数来自 Packages 或类对象。 */
declare function importClass(clazz: any): void;

/** 将整个 Java 包导入当前作用域。 */
declare function importPackage(pkg: any): void;

/**
 * Rhino 的 Java 适配器构造器：用 JS 对象实现 Java 接口/继承 Java 类。
 * 典型用法（给按钮设置点击监听）：
 *   btn.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
 *       onClick: function (v) { console.log("clicked"); }
 *   }));
 */
declare var JavaAdapter: any;

/* ================================================================== */
/* Android / AndroidX / Java 类型（依据公开 API 文档，按常用程度裁剪）      */
/* ================================================================== */

declare namespace java {

    namespace lang {

        class Object {
            getClass(): Class;
            hashCode(): number;
            equals(obj: any): boolean;
            toString(): string;
        }

        class Class extends Object {
            getName(): string;
            getSimpleName(): string;
            getCanonicalName(): string;
            isAssignableFrom(cls: Class): boolean;
        }
    }

    namespace io {

        class File extends java.lang.Object {
            constructor(path: string);
            constructor(parent: string, child: string);
            constructor(parent: File, child: string);

            getName(): string;
            getParent(): string;
            getParentFile(): File;
            getPath(): string;
            isAbsolute(): boolean;
            getAbsolutePath(): string;
            getAbsoluteFile(): File;
            getCanonicalPath(): string;
            getCanonicalFile(): File;
            toURI(): any;

            canRead(): boolean;
            canWrite(): boolean;
            exists(): boolean;
            isDirectory(): boolean;
            isFile(): boolean;
            isHidden(): boolean;
            lastModified(): number;
            length(): number;

            createNewFile(): boolean;
            delete(): boolean;
            deleteOnExit(): void;
            list(): string[];
            listFiles(): File[];
            listFiles(filter: any): File[];
            mkdir(): boolean;
            mkdirs(): boolean;
            renameTo(dest: File): boolean;
            setLastModified(time: number): boolean;
            setReadOnly(): boolean;
            setWritable(writable: boolean): boolean;
            setReadable(readable: boolean): boolean;
            setExecutable(executable: boolean): boolean;
            canExecute(): boolean;

            getTotalSpace(): number;
            getFreeSpace(): number;
            getUsableSpace(): number;

            static listRoots(): File[];
            static createTempFile(prefix: string, suffix: string): File;
            static createTempFile(prefix: string, suffix: string, directory: File): File;
        }
    }
}

declare namespace android {

    /* ------------------------------ app ------------------------------ */

    namespace app {

        /**
         * Activity：脚本经 getActivity() 拿到其实例。
         * 这里只声明常用成员，完整清单见 Android 文档 android.app.Activity。
         */
        class Activity extends android.content.Context {
            getIntent(): android.content.Intent;
            setIntent(intent: android.content.Intent): void;

            finish(): void;
            finishAffinity(): void;
            finishAndRemoveTask(): void;
            isFinishing(): boolean;
            isDestroyed(): boolean;
            recreate(): void;
            moveTaskToBack(nonRoot: boolean): boolean;

            startActivity(intent: android.content.Intent): void;
            startActivityForResult(intent: android.content.Intent, requestCode: number): void;
            startActivities(intents: android.content.Intent[]): void;
            setResult(resultCode: number): void;
            setResult(resultCode: number, data: android.content.Intent): void;

            findViewById<T extends android.view.View>(id: number): T;
            requireViewById<T extends android.view.View>(id: number): T;
            getCurrentFocus(): android.view.View | null;
            getWindow(): any;
            getWindowManager(): any;
            getLayoutInflater(): android.view.LayoutInflater;

            setContentView(view: android.view.View): void;
            setContentView(view: android.view.View, params: android.view.ViewGroup.LayoutParams): void;
            setContentView(layoutResID: number): void;
            addContentView(view: android.view.View, params: android.view.ViewGroup.LayoutParams): void;

            setTitle(title: string): void;
            setTitle(titleResId: number): void;

            getComponentName(): android.content.ComponentName;
            getCallingPackage(): string;
            getTaskId(): number;

            runOnUiThread(action: any): void;
            requestPermissions(permissions: string[], requestCode: number): void;
            shouldShowRequestPermissionRationale(permission: string): boolean;

            overridePendingTransition(enterAnim: number, exitAnim: number): void;
        }

        class Application extends android.content.Context {
            getProcessName(): string;
        }

        /* 常用管理器占位（仅表示可由 getSystemService 获得，细节以 Android 文档为准） */
        class ActivityManager extends java.lang.Object {
            getRunningAppProcesses(): any[];
            getMemoryClass(): number;
            getLargeMemoryClass(): number;
        }

        class AlarmManager extends java.lang.Object {
            set(type: number, triggerAtMillis: number, operation: any): void;
            setExact(type: number, triggerAtMillis: number, operation: any): void;
            cancel(operation: any): void;
        }

        class NotificationManager extends java.lang.Object {
            notify(id: number, notification: any): void;
            cancel(id: number): void;
            cancelAll(): void;
            createNotificationChannel(channel: any): void;
        }

        class PendingIntent extends java.lang.Object {
            static getActivity(context: android.content.Context, requestCode: number, intent: android.content.Intent, flags: number): PendingIntent;
            static getBroadcast(context: android.content.Context, requestCode: number, intent: android.content.Intent, flags: number): PendingIntent;
            static getService(context: android.content.Context, requestCode: number, intent: android.content.Intent, flags: number): PendingIntent;
            cancel(): void;
            send(): void;
        }
    }

    /* ---------------------------- content ---------------------------- */

    namespace content {

        /**
         * 宿主应用的 Application Context（全局变量 context 的类型）。
         *
         * 说明：
         * - 方法名以 Android 文档为准；Rhino 同时暴露短属性名（如 packageName），
         *   可经末尾索引签名访问。
         * - 未列出的公开成员会报类型错误；确有需要时用 `context["xxx"] as any` 访问，
         *   或补充到本文件。
         */
        class Context extends java.lang.Object {
            /* ---- 常用静态常量（类字段，脚本里通过 Packages/importClass 取用） ---- */
            static MODE_PRIVATE: number;
            static MODE_APPEND: number;
            static MODE_MULTI_PROCESS: number;
            static LAYOUT_INFLATER_SERVICE: string;
            static ACTIVITY_SERVICE: string;
            static ALARM_SERVICE: string;
            static AUDIO_SERVICE: string;
            static CLIPBOARD_SERVICE: string;
            static CONNECTIVITY_SERVICE: string;
            static DOWNLOAD_SERVICE: string;
            static INPUT_METHOD_SERVICE: string;
            static NOTIFICATION_SERVICE: string;
            static POWER_SERVICE: string;
            static SENSOR_SERVICE: string;
            static TELEPHONY_SERVICE: string;
            static UI_MODE_SERVICE: string;
            static VIBRATOR_SERVICE: string;
            static WALLPAPER_SERVICE: string;
            static WIFI_SERVICE: string;
            static WINDOW_SERVICE: string;

            /* ---- 上下文与包信息 ---- */
            getApplicationContext(): Context;
            getApplicationInfo(): android.content.pm.ApplicationInfo;
            getPackageName(): string;
            getPackageCodePath(): string;
            getPackageResourcePath(): string;
            getOpPackageName(): string;
            getClassLoader(): any;
            getAssets(): android.content.res.AssetManager;
            getResources(): android.content.res.Resources;
            getContentResolver(): ContentResolver;
            getPackageManager(): android.content.pm.PackageManager;
            getMainLooper(): android.os.Looper;
            getMainExecutor(): any;
            getSystemServiceName(serviceClass: any): string;

            /** 按名称获取系统服务；已知服务给出具体类型，其余返回 any */
            getSystemService(name: "layout_inflater"): android.view.LayoutInflater;
            getSystemService(name: "activity"): android.app.ActivityManager;
            getSystemService(name: "alarm"): android.app.AlarmManager;
            getSystemService(name: "notification"): android.app.NotificationManager;
            getSystemService(name: string): any;
            getSystemService<T>(serviceClass: any): T;

            /* ---- 应用私有存储 ---- */
            getFilesDir(): java.io.File;
            getCacheDir(): java.io.File;
            getCodeCacheDir(): java.io.File;
            getNoBackupFilesDir(): java.io.File;
            getDataDir(): java.io.File;
            getDir(name: string, mode: number): java.io.File;
            getFileStreamPath(name: string): java.io.File;
            getDatabasePath(name: string): java.io.File;
            getExternalCacheDir(): java.io.File;
            getExternalCacheDirs(): java.io.File[];
            getExternalFilesDir(type: string | null): java.io.File;
            getExternalFilesDirs(type: string): java.io.File[];
            getExternalMediaDirs(): java.io.File[];
            getObbDir(): java.io.File;
            getObbDirs(): java.io.File[];
            fileList(): string[];
            databaseList(): string[];
            openFileInput(name: string): any;
            openFileOutput(name: string, mode: number): any;
            deleteFile(name: string): boolean;
            deleteDatabase(name: string): boolean;
            deleteSharedPreferences(name: string): boolean;

            /* ---- 设置（SharedPreferences） ---- */
            getSharedPreferences(name: string, mode: number): SharedPreferences;
            getPreferences(mode: number): SharedPreferences;
            moveSharedPreferencesFrom(sourceContext: Context, name: string): boolean;
            moveDatabaseFrom(sourceContext: Context, name: string): boolean;

            /* ---- 资源 ---- */
            getString(resId: number): string;
            getString(resId: number, ...formatArgs: any[]): string;
            getText(resId: number): string;
            getColor(resId: number): number;
            getColorStateList(resId: number): android.content.res.ColorStateList;
            getDrawable(resId: number): android.graphics.drawable.Drawable;
            obtainStyledAttributes(attrs: any, attrsSet: number[]): any;
            getTheme(): android.content.res.Theme;
            setTheme(resId: number): void;

            /* ---- 权限 ---- */
            checkPermission(permission: string, pid: number, uid: number): number;
            checkSelfPermission(permission: string): number;
            checkCallingPermission(permission: string): number;
            checkCallingOrSelfPermission(permission: string): number;
            enforcePermission(permission: string, pid: number, uid: number, message: string): void;
            enforceCallingPermission(permission: string, message: string): void;
            enforceCallingOrSelfPermission(permission: string, message: string): void;
            grantUriPermission(toPackage: string, uri: android.net.Uri, modeFlags: number): void;
            revokeUriPermission(uri: android.net.Uri, modeFlags: number): void;

            /* ---- 组件与服务 ---- */
            startActivity(intent: Intent): void;
            startActivity(intent: Intent, options: android.os.Bundle): void;
            startActivities(intents: Intent[]): void;
            startService(service: Intent): android.content.ComponentName | null;
            startForegroundService(service: Intent): android.content.ComponentName | null;
            stopService(name: Intent): boolean;
            bindService(service: Intent, conn: any, flags: number): boolean;
            unbindService(conn: any): void;
            startInstrumentation(className: android.content.ComponentName, profileFile: string, arguments: android.os.Bundle): boolean;

            /* ---- 广播 ---- */
            sendBroadcast(intent: Intent): void;
            sendBroadcast(intent: Intent, receiverPermission: string): void;
            sendOrderedBroadcast(intent: Intent, receiverPermission: string): void;
            registerReceiver(receiver: any, filter: any): Intent | null;
            registerReceiver(receiver: any, filter: any, flags: number): Intent | null;
            registerReceiver(receiver: any, filter: any, broadcastPermission: string, scheduler: android.os.Handler): Intent | null;
            unregisterReceiver(receiver: any): void;

            /* ---- 存储开关 ---- */
            isDeviceProtectedStorage(): boolean;
            createDeviceProtectedStorageContext(): Context;
            createCredentialProtectedStorageContext(): Context;
            createConfigurationContext(overrideConfiguration: any): Context;
            createDisplayContext(display: any): Context;
            createPackageContext(packageName: string, flags: number): Context;
            createPackageContextAsUser(packageName: string, flags: number, user: any): Context;

            /* ---- 其他 ---- */
            registerComponentCallbacks(callback: any): void;
            unregisterComponentCallbacks(callback: any): void;
            onTrimMemory(level: number): void;
            onConfigurationChanged(newConfig: any): void;

            /** Rhino 暴露的短属性名及未列出的原生成员（如 obbDir、cacheDir 等） */
            [key: string]: any;
        }

        class Intent extends java.lang.Object {
            constructor();
            constructor(action: string);
            constructor(action: string, uri: android.net.Uri);
            constructor(ctx: Context, cls: any);
            constructor(action: string, uri: android.net.Uri, ctx: Context, cls: any);
            constructor(other: Intent);

            /* 静态常量（常用） */
            static ACTION_VIEW: string;
            static ACTION_MAIN: string;
            static ACTION_SEND: string;
            static ACTION_SENDTO: string;
            static ACTION_PICK: string;
            static ACTION_GET_CONTENT: string;
            static ACTION_EDIT: string;
            static ACTION_INSERT: string;
            static ACTION_DIAL: string;
            static ACTION_CALL: string;
            static CATEGORY_LAUNCHER: string;
            static CATEGORY_DEFAULT: string;
            static CATEGORY_BROWSABLE: string;
            static CATEGORY_OPENABLE: string;
            static EXTRA_TEXT: string;
            static EXTRA_SUBJECT: string;
            static EXTRA_EMAIL: string;
            static EXTRA_CC: string;
            static EXTRA_BCC: string;
            static EXTRA_STREAM: string;
            static FLAG_ACTIVITY_NEW_TASK: number;
            static FLAG_ACTIVITY_CLEAR_TOP: number;
            static FLAG_ACTIVITY_SINGLE_TOP: number;
            static FLAG_ACTIVITY_NO_HISTORY: number;
            static FLAG_ACTIVITY_CLEAR_TASK: number;
            static FLAG_GRANT_READ_URI_PERMISSION: number;
            static FLAG_GRANT_WRITE_URI_PERMISSION: number;

            getAction(): string;
            setAction(action: string): Intent;
            getData(): android.net.Uri | null;
            setData(data: android.net.Uri | null): Intent;
            getDataString(): string | null;
            setDataAndType(data: android.net.Uri | null, type: string | null): Intent;
            getType(): string | null;
            setType(type: string | null): Intent;
            setPackage(packageName: string | null): Intent;
            getPackage(): string | null;
            getComponent(): android.content.ComponentName | null;
            setComponent(component: android.content.ComponentName | null): Intent;
            setClassName(packageName: string, className: string): Intent;
            setClass(ctx: Context, cls: any): Intent;
            addCategory(category: string): Intent;
            getCategories(): string[] | null;
            addFlags(flags: number): Intent;
            setFlags(flags: number): Intent;
            getFlags(): number;
            setIdentifier(identifier: string): Intent;
            getIdentifier(): string | null;

            putExtra(name: string, value: any): Intent;
            putExtras(src: Intent): Intent;
            putExtras(extras: android.os.Bundle): Intent;
            getExtras(): android.os.Bundle | null;
            getStringExtra(name: string): string | null;
            getIntExtra(name: string, defaultValue: number): number;
            getBooleanExtra(name: string, defaultValue: boolean): boolean;
            getLongExtra(name: string, defaultValue: number): number;
            getDoubleExtra(name: string, defaultValue: number): number;
            getFloatExtra(name: string, defaultValue: number): number;
            getStringArrayExtra(name: string): string[] | null;
            getStringArrayListExtra(name: string): string[] | null;
            getParcelableExtra(name: string): any;
            getSerializableExtra(name: string): any;
            hasExtra(name: string): boolean;
            removeExtra(name: string): Intent;

            resolveActivity(pm: android.content.pm.PackageManager): android.content.pm.ResolveInfo | null;
            resolveActivityInfo(pm: android.content.pm.PackageManager, flags: number): android.content.pm.ActivityInfo | null;
            setClipData(clip: any): void;
            getClipData(): any;

            static createChooser(target: Intent, title: string): Intent;
            static parseUri(uriString: string, flags: number): Intent;
        }

        class ComponentName extends java.lang.Object {
            constructor(pkg: string, cls: string);
            constructor(ctx: Context, cls: any);
            constructor(ctx: Context, cls: string);
            getPackageName(): string;
            getClassName(): string;
            getShortClassName(): string;
            flattenToString(): string;
            flattenToShortString(): string;
            static unflattenFromString(str: string): ComponentName | null;
        }

        interface SharedPreferences {
            getAll(): { [key: string]: any };
            getString(key: string, defValue: string | null): string | null;
            getStringSet(key: string, defValue: string[] | null): string[] | null;
            getInt(key: string, defValue: number): number;
            getLong(key: string, defValue: number): number;
            getFloat(key: string, defValue: number): number;
            getBoolean(key: string, defValue: boolean): boolean;
            contains(key: string): boolean;
            edit(): SharedPreferences.Editor;
            registerOnSharedPreferenceChangeListener(listener: any): void;
            unregisterOnSharedPreferenceChangeListener(listener: any): void;
        }

        namespace SharedPreferences {
            interface Editor {
                putString(key: string, value: string | null): Editor;
                putStringSet(key: string, value: string[] | null): Editor;
                putInt(key: string, value: number): Editor;
                putLong(key: string, value: number): Editor;
                putFloat(key: string, value: number): Editor;
                putBoolean(key: string, value: boolean): Editor;
                remove(key: string): Editor;
                clear(): Editor;
                commit(): boolean;
                apply(): void;
            }
        }

        class ContentResolver extends java.lang.Object {
            getType(uri: android.net.Uri): string | null;
            query(uri: android.net.Uri, projection: string[] | null, selection: string | null, selectionArgs: string[] | null, sortOrder: string | null): any | null;
            insert(uri: android.net.Uri, values: any): android.net.Uri | null;
            delete(uri: android.net.Uri, selection: string | null, selectionArgs: string[] | null): number;
            update(uri: android.net.Uri, values: any, selection: string | null, selectionArgs: string[] | null): number;
            openInputStream(uri: android.net.Uri): any;
            openOutputStream(uri: android.net.Uri): any;
            openOutputStream(uri: android.net.Uri, mode: string): any;
            openFileDescriptor(uri: android.net.Uri, mode: string): any;
            notifyChange(uri: android.net.Uri, observer: any): void;
            call(method: string, arg: string | null, extras: android.os.Bundle | null): android.os.Bundle | null;
        }

        class ClipboardManager extends java.lang.Object {
            getText(): string | null;
            setText(text: string): void;
            setPrimaryClip(clip: any): void;
            getPrimaryClip(): any;
            hasPrimaryClip(): boolean;
        }
    }

    /* --------------------------- content.pm -------------------------- */

    namespace content.pm {

        class ApplicationInfo extends java.lang.Object {
            packageName: string;
            name: string | null;
            labelRes: number;
            nonLocalizedLabel: string | null;
            icon: number;
            uid: number;
            dataDir: string;
            sourceDir: string;
            publicSourceDir: string;
            targetSdkVersion: number;
            flags: number;
        }

        class ActivityInfo extends java.lang.Object {
            name: string;
            packageName: string;
            exported: boolean;
            labelRes: number;
            icon: number;
        }

        class ResolveInfo extends java.lang.Object {
            activityInfo: ActivityInfo | null;
            resolvePackageName: string | null;
            labelRes: number;
            icon: number;
        }

        class PackageManager extends java.lang.Object {
            static GET_ACTIVITIES: number;
            static GET_SERVICES: number;
            static GET_RECEIVERS: number;
            static GET_PROVIDERS: number;
            static GET_META_DATA: number;
            static GET_PERMISSIONS: number;
            static MATCH_ALL: number;

            getPackageInfo(packageName: string, flags: number): any;
            getApplicationInfo(packageName: string, flags: number): ApplicationInfo;
            getInstalledPackages(flags: number): any[];
            getInstalledApplications(flags: number): any[];
            resolveActivity(intent: android.content.Intent, flags: number): ResolveInfo | null;
            queryIntentActivities(intent: android.content.Intent, flags: number): ResolveInfo[];
            queryIntentServices(intent: android.content.Intent, flags: number): any[];
            getInstallerPackageName(packageName: string): string | null;
            getApplicationLabel(applicationInfo: ApplicationInfo): string;
            getDrawable(packageName: string, resid: number, appInfo: ApplicationInfo): android.graphics.drawable.Drawable | null;
            checkPermission(permName: string, pkgName: string): number;
        }
    }

    /* -------------------------- content.res -------------------------- */

    namespace content.res {

        class Resources extends java.lang.Object {
            getAssets(): AssetManager;
            getConfiguration(): Configuration;
            getDisplayMetrics(): any;
            getIdentifier(name: string, defType: string, defPackage: string): number;
            getString(resId: number): string;
            getString(resId: number, ...formatArgs: any[]): string;
            getText(resId: number): string;
            getStringArray(resId: number): string[];
            getTextArray(resId: number): string[];
            getIntArray(resId: number): number[];
            getBoolean(resId: number): boolean;
            getInteger(resId: number): number;
            getColor(resId: number): number;
            getColorStateList(resId: number): ColorStateList;
            getDrawable(resId: number): android.graphics.drawable.Drawable;
            getDimension(resId: number): number;
            getDimensionPixelSize(resId: number): number;
            getDimensionPixelOffset(resId: number): number;
            openRawResource(resId: number): any;
            static getSystem(): Resources;
        }

        class Theme extends java.lang.Object {
            applyStyle(resid: number, force: boolean): void;
            obtainStyledAttributes(attrs: number[]): any;
            resolveAttribute(resid: number, outValue: any, resolveRefs: boolean): boolean;
        }

        class AssetManager extends java.lang.Object {
            open(fileName: string): any;
            open(fileName: string, accessMode: number): any;
            openFd(fileName: string): any;
            list(path: string): string[];
            getLocales(): string[];
            close(): void;
        }

        class ColorStateList extends java.lang.Object {
            getColorForState(stateSet: number[], defaultColor: number): number;
            getDefaultColor(): number;
            isStateful(): boolean;
            static valueOf(color: number): ColorStateList;
        }

        class Configuration extends java.lang.Object {
            orientation: number;
            locale: any;
            fontScale: number;
            static ORIENTATION_PORTRAIT: number;
            static ORIENTATION_LANDSCAPE: number;
            static ORIENTATION_UNDEFINED: number;
            static UI_MODE_NIGHT_NO: number;
            static UI_MODE_NIGHT_YES: number;
            static UI_MODE_TYPE_UNDEFINED: number;
            static UI_MODE_TYPE_NORMAL: number;
        }
    }

    /* ----------------------------- os -------------------------------- */

    namespace os {

        class Bundle extends java.lang.Object {
            constructor();
            constructor(other: Bundle);

            clear(): void;
            containsKey(key: string): boolean;
            size(): number;
            isEmpty(): boolean;
            keySet(): string[];
            remove(key: string): void;
            putAll(bundle: Bundle): void;

            get(key: string): any;
            getString(key: string): string | null;
            getString(key: string, defaultValue: string): string | null;
            getInt(key: string): number;
            getInt(key: string, defaultValue: number): number;
            getLong(key: string): number;
            getLong(key: string, defaultValue: number): number;
            getBoolean(key: string): boolean;
            getBoolean(key: string, defaultValue: boolean): boolean;
            getFloat(key: string): number;
            getDouble(key: string): number;
            getStringArray(key: string): string[] | null;
            getParcelable(key: string): any;
            getBundle(key: string): Bundle | null;

            putString(key: string, value: string | null): void;
            putInt(key: string, value: number): void;
            putLong(key: string, value: number): void;
            putBoolean(key: string, value: boolean): void;
            putFloat(key: string, value: number): void;
            putDouble(key: string, value: number): void;
            putStringArray(key: string, value: string[] | null): void;
            putParcelable(key: string, value: any): void;
            putBundle(key: string, value: Bundle | null): void;
        }

        class Handler extends java.lang.Object {
            constructor();
            constructor(looper: Looper);
            constructor(looper: Looper, callback: any);

            post(action: any): boolean;
            postDelayed(action: any, delayMillis: number): boolean;
            postAtFrontOfQueue(action: any): boolean;
            removeCallbacks(action: any): void;
            removeCallbacksAndMessages(token?: any): void;
            sendEmptyMessage(what: number): boolean;
            sendMessage(message: any): boolean;
            sendMessageDelayed(message: any, delayMillis: number): boolean;
            obtainMessage(): any;
            obtainMessage(what: number): any;
            obtainMessage(what: number, obj: any): any;
            getLooper(): Looper;
            static createAsync(looper: Looper): Handler;
        }

        class Looper extends java.lang.Object {
            getThread(): any;
            getQueue(): any;
            isCurrentThread(): boolean;
            quit(): void;
            quitSafely(): void;
            static myLooper(): Looper | null;
            static getMainLooper(): Looper;
            static myQueue(): any;
            static prepare(): void;
            static loop(): void;
        }

        class PowerManager extends java.lang.Object {
            isScreenOn(): boolean;
            isInteractive(): boolean;
            newWakeLock(flags: number, tag: string): any;
        }
    }

    /* ---------------------------- net -------------------------------- */

    namespace net {

        class Uri extends java.lang.Object {
            getScheme(): string | null;
            getHost(): string | null;
            getPort(): number;
            getPath(): string | null;
            getQuery(): string | null;
            getFragment(): string | null;
            getAuthority(): string | null;
            getLastPathSegment(): string | null;
            getPathSegments(): string[];
            getQueryParameterNames(): string[];
            getQueryParameter(key: string): string | null;
            isAbsolute(): boolean;
            isOpaque(): boolean;
            normalizeScheme(): Uri;
            buildUpon(): any;
            static parse(uriString: string): Uri;
            static fromFile(file: java.io.File): Uri;
            static fromParts(scheme: string, ssp: string, fragment: string): Uri;
            static encode(s: string): string;
            static decode(s: string): string;
            static withAppendedPath(baseUri: Uri, pathSegment: string): Uri;
        }
    }

    /* --------------------------- text ------------------------------- */

    namespace text {

        class InputType {
            static TYPE_CLASS_TEXT: number;
            static TYPE_CLASS_NUMBER: number;
            static TYPE_CLASS_PHONE: number;
            static TYPE_CLASS_DATETIME: number;
            static TYPE_TEXT_FLAG_CAP_SENTENCES: number;
            static TYPE_TEXT_FLAG_CAP_WORDS: number;
            static TYPE_TEXT_FLAG_CAP_CHARACTERS: number;
            static TYPE_TEXT_FLAG_MULTI_LINE: number;
            static TYPE_TEXT_FLAG_NO_SUGGESTIONS: number;
            static TYPE_TEXT_VARIATION_PASSWORD: number;
            static TYPE_TEXT_VARIATION_VISIBLE_PASSWORD: number;
            static TYPE_TEXT_VARIATION_URI: number;
            static TYPE_TEXT_VARIATION_EMAIL_ADDRESS: number;
            static TYPE_NUMBER_VARIATION_PASSWORD: number;
        }

        class TextUtils extends java.lang.Object {
            static isEmpty(str: string | null): boolean;
            static join(delimiter: string, tokens: any[]): string;
            static equals(a: string | null, b: string | null): boolean;
        }
    }

    /* --------------------------- util ------------------------------- */

    namespace util {

        class Base64 {
            static encodeToString(input: any[], flags: number): string;
            static decode(str: string, flags: number): any[];
            static NO_WRAP: number;
            static DEFAULT: number;
            static URL_SAFE: number;
            static NO_PADDING: number;
        }

        class Log {
            static v(tag: string, msg: string): number;
            static d(tag: string, msg: string): number;
            static i(tag: string, msg: string): number;
            static w(tag: string, msg: string): number;
            static e(tag: string, msg: string): number;
            static wtf(tag: string, msg: string): number;
            static isLoggable(tag: string, level: number): boolean;
        }
    }

    /* -------------------------- graphics ---------------------------- */

    namespace graphics {

        class Color extends java.lang.Object {
            static BLACK: number;
            static DKGRAY: number;
            static GRAY: number;
            static LTGRAY: number;
            static WHITE: number;
            static RED: number;
            static GREEN: number;
            static BLUE: number;
            static YELLOW: number;
            static CYAN: number;
            static MAGENTA: number;
            static TRANSPARENT: number;

            static parseColor(colorString: string): number;
            static rgb(red: number, green: number, blue: number): number;
            static argb(alpha: number, red: number, green: number, blue: number): number;
            static red(color: number): number;
            static green(color: number): number;
            static blue(color: number): number;
            static alpha(color: number): number;
        }

        class Rect extends java.lang.Object {
            left: number;
            top: number;
            right: number;
            bottom: number;
            constructor(left: number, top: number, right: number, bottom: number);
            constructor();
            width(): number;
            height(): number;
            centerX(): number;
            centerY(): number;
            contains(x: number, y: number): boolean;
            intersect(rect: Rect): boolean;
            union(rect: Rect): boolean;
            offset(dx: number, dy: number): void;
        }

        class Point extends java.lang.Object {
            x: number;
            y: number;
            constructor();
            constructor(x: number, y: number);
            set(x: number, y: number): void;
        }

        class Bitmap extends java.lang.Object {
            getWidth(): number;
            getHeight(): number;
            recycle(): void;
            isRecycled(): boolean;
            compress(format: any, quality: number, stream: any): boolean;
            static createBitmap(width: number, height: number, config: any): Bitmap;
            static createScaledBitmap(src: Bitmap, dstWidth: number, dstHeight: number, filter: boolean): Bitmap;
        }

        namespace drawable {

            class Drawable extends java.lang.Object {
                draw(canvas: any): void;
                setBounds(left: number, top: number, right: number, bottom: number): void;
                setBounds(bounds: android.graphics.Rect): void;
                copyBounds(): android.graphics.Rect;
                getBounds(): android.graphics.Rect;
                getIntrinsicWidth(): number;
                getIntrinsicHeight(): number;
                getMinimumWidth(): number;
                getMinimumHeight(): number;
                setAlpha(alpha: number): void;
                getAlpha(): number;
                mutate(): Drawable;
                getCurrent(): Drawable;
                invalidateSelf(): void;
                setVisible(visible: boolean, restart: boolean): boolean;
                isVisible(): boolean;
                setColorFilter(color: number): void;
                clearColorFilter(): void;
                setState(stateSet: number[]): boolean;
                getState(): number[];
                jumpToCurrentState(): void;
                static createFromPath(path: string): Drawable;
                static createFromStream(is: any, srcName: string): Drawable;
            }

            class ColorDrawable extends Drawable {
                constructor();
                constructor(color: number);
                getColor(): number;
                setColor(color: number): void;
            }
        }
    }

    /* ---------------------------- view ------------------------------ */

    namespace view {

        class Gravity {
            static NO_GRAVITY: number;
            static AXIS_SPECIFIED: number;
            static AXIS_PULL_BEFORE: number;
            static AXIS_PULL_AFTER: number;
            static AXIS_CLIP: number;
            static TOP: number;
            static BOTTOM: number;
            static LEFT: number;
            static RIGHT: number;
            static CENTER_VERTICAL: number;
            static FILL_VERTICAL: number;
            static CENTER_HORIZONTAL: number;
            static FILL_HORIZONTAL: number;
            static CENTER: number;
            static FILL: number;
            static CLIP_VERTICAL: number;
            static CLIP_HORIZONTAL: number;
            static START: number;
            static END: number;
            static RELATIVE_LAYOUT_DIRECTION: number;

            static apply(gravity: number, w: number, h: number, container: android.graphics.Rect, outRect: android.graphics.Rect): void;
            static getAbsoluteGravity(gravity: number, layoutDirection: number): number;
        }

        class MotionEvent extends java.lang.Object {
            static ACTION_DOWN: number;
            static ACTION_UP: number;
            static ACTION_MOVE: number;
            static ACTION_CANCEL: number;
            static ACTION_OUTSIDE: number;

            getAction(): number;
            getX(): number;
            getY(): number;
            getRawX(): number;
            getRawY(): number;
            getPointerCount(): number;
            getPointerId(pointerIndex: number): number;
            findPointerIndex(pointerId: number): number;
            getX(pointerIndex: number): number;
            getY(pointerIndex: number): number;
            getDownTime(): number;
            getEventTime(): number;
            getEdgeFlags(): number;
            getPressure(): number;
            getSize(): number;
        }

        interface OnClickListener {
            onClick(v: android.view.View): void;
        }

        interface OnLongClickListener {
            onLongClick(v: android.view.View): boolean;
        }

        interface OnTouchListener {
            onTouch(v: android.view.View, event: android.view.MotionEvent): boolean;
        }

        interface OnFocusChangeListener {
            onFocusChange(v: android.view.View, hasFocus: boolean): void;
        }

        interface OnKeyListener {
            onKey(v: android.view.View, keyCode: number, event: android.view.KeyEvent): boolean;
        }

        class KeyEvent extends java.lang.Object {
            static ACTION_DOWN: number;
            static ACTION_UP: number;
            static KEYCODE_BACK: number;
            static KEYCODE_ENTER: number;
            static KEYCODE_DPAD_CENTER: number;
            getAction(): number;
            getKeyCode(): number;
            getRepeatCount(): number;
            getDownTime(): number;
            getEventTime(): number;
            hasModifiers(modifiers: number): boolean;
        }

        /**
         * Android View：findViewById/loadUI 返回的对象。
         * 完整清单见 Android 文档 android.view.View；未列出的成员可用 `(view as any)` 访问。
         */
        class View extends java.lang.Object {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number, defStyleRes: number);

            static VISIBLE: number;
            static INVISIBLE: number;
            static GONE: number;
            static LAYOUT_DIRECTION_LTR: number;
            static LAYOUT_DIRECTION_RTL: number;

            /* 标识与状态 */
            getId(): number;
            setId(id: number): void;
            getTag(): any;
            setTag(tag: any): void;
            getVisibility(): number;
            setVisibility(visibility: number): void;
            isEnabled(): boolean;
            setEnabled(enabled: boolean): void;
            isClickable(): boolean;
            setClickable(clickable: boolean): void;
            isLongClickable(): boolean;
            setLongClickable(longClickable: boolean): void;
            isFocused(): boolean;
            hasFocus(): boolean;
            isSelected(): boolean;
            setSelected(selected: boolean): void;
            isActivated(): boolean;
            setActivated(activated: boolean): void;
            isShown(): boolean;
            isInEditMode(): boolean;
            isDirty(): boolean;
            willNotDraw(): boolean;
            isOpaque(): boolean;
            isHardwareAccelerated(): boolean;
            isLaidOut(): boolean;
            isAttachedToWindow(): boolean;
            getAlpha(): number;
            setAlpha(alpha: number): void;
            getElevation(): number;
            setElevation(elevation: number): void;
            getRotation(): number;
            setRotation(rotation: number): void;
            getRotationX(): number;
            setRotationX(rotation: number): void;
            getRotationY(): number;
            setRotationY(rotation: number): void;
            getScaleX(): number;
            setScaleX(scale: number): void;
            getScaleY(): number;
            setScaleY(scale: number): void;
            getTranslationX(): number;
            setTranslationX(translation: number): void;
            getTranslationY(): number;
            setTranslationY(translation: number): void;
            getTranslationZ(): number;
            setTranslationZ(translation: number): void;
            getX(): number;
            setX(x: number): void;
            getY(): number;
            setY(y: number): void;
            getZ(): number;
            setZ(z: number): void;
            getPivotX(): number;
            setPivotX(pivotX: number): void;
            getPivotY(): number;
            setPivotY(pivotY: number): void;

            /* 布局与尺寸 */
            getLayoutParams(): android.view.ViewGroup.LayoutParams;
            setLayoutParams(params: android.view.ViewGroup.LayoutParams): void;
            getWidth(): number;
            getHeight(): number;
            getMeasuredWidth(): number;
            getMeasuredHeight(): number;
            getLeft(): number;
            getTop(): number;
            getRight(): number;
            getBottom(): number;
            getPaddingLeft(): number;
            getPaddingTop(): number;
            getPaddingRight(): number;
            getPaddingBottom(): number;
            setPadding(left: number, top: number, right: number, bottom: number): void;
            setPaddingRelative(start: number, top: number, end: number, bottom: number): void;
            measure(widthMeasureSpec: number, heightMeasureSpec: number): void;
            layout(l: number, t: number, r: number, b: number): void;
            requestLayout(): void;
            forceLayout(): void;
            invalidate(): void;
            invalidate(dirty: android.graphics.Rect): void;
            postInvalidate(): void;
            bringToFront(): void;
            setMinimumWidth(width: number): void;
            setMinimumHeight(height: number): void;

            /* 背景与前景 */
            getBackground(): android.graphics.drawable.Drawable | null;
            setBackground(background: android.graphics.drawable.Drawable | null): void;
            setBackgroundColor(color: number): void;
            setBackgroundResource(resId: number): void;
            getForeground(): android.graphics.drawable.Drawable | null;
            setForeground(foreground: android.graphics.drawable.Drawable | null): void;

            /* 内容与无障碍 */
            getContentDescription(): string;
            setContentDescription(contentDescription: string | null): void;
            getTooltipText(): string | null;
            setTooltipText(tooltip: string | null): void;
            announceForAccessibility(text: string): void;

            /* 事件与监听 */
            performClick(): boolean;
            performLongClick(): boolean;
            callOnClick(): boolean;
            hasOnClickListeners(): boolean;
            setOnClickListener(listener: OnClickListener): void;
            setOnClickListener(listener: (v: android.view.View) => void): void;
            setOnLongClickListener(listener: OnLongClickListener): void;
            setOnLongClickListener(listener: (v: android.view.View) => boolean): void;
            setOnTouchListener(listener: OnTouchListener): void;
            setOnTouchListener(listener: (v: android.view.View, event: android.view.MotionEvent) => boolean): void;
            setOnFocusChangeListener(listener: OnFocusChangeListener): void;
            setOnFocusChangeListener(listener: (v: android.view.View, hasFocus: boolean) => void): void;
            setOnKeyListener(listener: OnKeyListener): void;
            setOnKeyListener(listener: (v: android.view.View, keyCode: number, event: android.view.KeyEvent) => boolean): void;
            setOnCreateContextMenuListener(listener: any): void;
            setOnDragListener(listener: any): void;
            setOnScrollChangeListener(listener: any): void;

            /* 层级与窗口 */
            getParent(): any;
            getRootView(): android.view.View;
            getViewTreeObserver(): any;
            getHandler(): android.os.Handler | null;
            getWindowToken(): any;
            getContext(): android.content.Context;
            getResources(): android.content.res.Resources;
            getDisplay(): any;
            post(action: any): boolean;
            postDelayed(action: any, delayMillis: number): boolean;
            postOnAnimation(action: any): void;
            removeCallbacks(action: any): boolean;
            animate(): any;
            findFocus(): android.view.View | null;
            focusSearch(direction: number): android.view.View | null;
            clearFocus(): void;
            requestFocus(): boolean;
            setFocusable(focusable: boolean): void;
            setFocusableInTouchMode(focusable: boolean): void;
            setKeepScreenOn(keepScreenOn: boolean): void;
            setHapticFeedbackEnabled(enabled: boolean): void;
            setSoundEffectsEnabled(enabled: boolean): void;
            setScrollBarSize(size: number): void;
            setScrollContainer(isScrollContainer: boolean): void;
            setScrollIndicators(indicators: number): void;
            setOverScrollMode(overScrollMode: number): void;
            setLayerType(layerType: number, paint: any): void;
            static generateViewId(): number;
            static getDefaultSize(size: number, measureSpec: number): number;
            static combineMeasuredStates(curState: number, newState: number): number;
        }

        class ViewGroup extends android.view.View {
            addView(child: android.view.View): void;
            addView(child: android.view.View, index: number): void;
            addView(child: android.view.View, params: android.view.ViewGroup.LayoutParams): void;
            addView(child: android.view.View, index: number, params: android.view.ViewGroup.LayoutParams): void;
            addView(child: android.view.View, width: number, height: number): void;
            removeView(view: android.view.View): void;
            removeViewAt(index: number): void;
            removeViews(start: number, count: number): void;
            removeAllViews(): void;
            indexOfChild(child: android.view.View): number;
            getChildCount(): number;
            getChildAt(index: number): android.view.View;
            bringChildToFront(child: android.view.View): void;
            generateDefaultLayoutParams(): android.view.ViewGroup.LayoutParams;
            checkLayoutParams(params: android.view.ViewGroup.LayoutParams): boolean;
            setClipChildren(clipChildren: boolean): void;
            setClipToPadding(clipToPadding: boolean): void;
            setLayoutMode(mode: number): void;
            setLayoutDirection(layoutDirection: number): void;
            setDescendantFocusability(focusability: number): void;
            setMotionEventSplittingEnabled(split: boolean): void;
            requestDisallowInterceptTouchEvent(disallowIntercept: boolean): void;
        }

        namespace ViewGroup {
            class LayoutParams extends java.lang.Object {
                static MATCH_PARENT: number;
                static WRAP_CONTENT: number;
                width: number;
                height: number;
                constructor(width: number, height: number);
            }

            class MarginLayoutParams extends android.view.ViewGroup.LayoutParams {
                leftMargin: number;
                topMargin: number;
                rightMargin: number;
                bottomMargin: number;
                constructor(width: number, height: number);
                constructor(source: android.view.ViewGroup.LayoutParams);
                setMargins(left: number, top: number, right: number, bottom: number): void;
            }
        }

        class LayoutInflater extends java.lang.Object {
            cloneInContext(newContext: android.content.Context): LayoutInflater;
            createView(name: string, prefix: string | null, attrs: any): android.view.View;
            inflate(resource: number, root: android.view.ViewGroup | null): android.view.View;
            inflate(resource: number, root: android.view.ViewGroup | null, attachToRoot: boolean): android.view.View;
            static from(context: android.content.Context): LayoutInflater;
        }

        class WindowManager extends java.lang.Object {
            getDefaultDisplay(): any;
        }

        class Display extends java.lang.Object {
            getName(): string;
            getWidth(): number;
            getHeight(): number;
            getRotation(): number;
            getSize(outSize: android.graphics.Point): void;
            getRealSize(outSize: android.graphics.Point): void;
            getMetrics(outMetrics: any): void;
        }
    }

    /* --------------------------- widget ----------------------------- */

    namespace widget {

        /**
         * TextView：脚本文本控件（loadUI 的 text/edit 节点基于它）。
         * getText()/setText() 除方法形式外，Rhino 亦暴露 text 短属性。
         */
        class TextView extends android.view.View {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);

            getText(): string;
            setText(text: string): void;
            setText(text: string, bufferType: any): void;
            append(text: string): void;
            getHint(): string;
            setHint(hint: string | number): void;
            setHintTextColor(color: number): void;
            getCurrentTextColor(): number;
            setTextColor(color: number): void;
            setTextColor(colors: android.content.res.ColorStateList): void;
            setTextSize(size: number): void;
            setTextSize(unit: number, size: number): void;
            setGravity(gravity: number): void;
            getGravity(): number;
            setMaxLines(maxLines: number): void;
            getMaxLines(): number;
            setMinLines(minLines: number): void;
            setLines(lines: number): void;
            setSingleLine(): void;
            setSingleLine(single: boolean): void;
            setEllipsize(where: any): void;
            setInputType(type: number): void;
            getInputType(): number;
            setRawInputType(type: number): void;
            setImeOptions(imeOptions: number): void;
            setMaxWidth(maxWidth: number): void;
            setMinWidth(minWidth: number): void;
            setMinHeight(minHeight: number): void;
            setLineSpacing(add: number, mult: number): void;
            setTextIsSelectable(selectable: boolean): void;
            setAutoLinkMask(mask: number): void;
            setCompoundDrawablePadding(pad: number): void;
            setCompoundDrawablesWithIntrinsicBounds(left: number, top: number, right: number, bottom: number): void;
            addTextChangedListener(watcher: any): void;
            removeTextChangedListener(watcher: any): void;
            setMovementMethod(movement: any): void;
            setTransformationMethod(method: any): void;
            setShadowLayer(radius: number, dx: number, dy: number, color: number): void;
            setLetterSpacing(letterSpacing: number): void;
            setFontFeatureSettings(settings: string): void;
            setIncludeFontPadding(includepad: boolean): void;
            setHorizontallyScrolling(singleLine: boolean): void;
            setMarqueeRepeatLimit(marqueeLimit: number): void;
            setFreezesText(freezesText: boolean): void;
            getEditableText(): any;
            setEditableFactory(factory: any): void;
            getPaint(): any;
            setPaintFlags(paintFlags: number): void;
            getPaintFlags(): number;
            getBaseline(): number;
            setTextKeepState(text: string): void;
            setSelection(start: number, end: number): void;
            setSelection(index: number): void;
            getSelectionStart(): number;
            getSelectionEnd(): number;
            length(): number;
        }

        class Button extends android.widget.TextView {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);
        }

        class EditText extends android.widget.TextView {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);

            selectAll(): void;
            setSelection(start: number, end: number): void;
            setSelection(index: number): void;
            extendSelection(index: number): void;
            getSelectionStart(): number;
            getSelectionEnd(): number;
            setEllipsize(where: any): void;
        }

        class LinearLayout extends android.view.ViewGroup {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);

            static HORIZONTAL: number;
            static VERTICAL: number;

            getOrientation(): number;
            setOrientation(orientation: number): void;
            getGravity(): number;
            setGravity(gravity: number): void;
            setHorizontalGravity(horizontalGravity: number): void;
            setVerticalGravity(verticalGravity: number): void;
            getWeightSum(): number;
            setWeightSum(weightSum: number): void;
            setBaselineAligned(baselineAligned: boolean): void;
            setMeasureWithLargestChildEnabled(enabled: boolean): void;
            setDividerDrawable(divider: android.graphics.drawable.Drawable): void;
            setDividerPadding(padding: number): void;
            setShowDividers(showDividers: number): void;
            generateDefaultLayoutParams(): android.widget.LinearLayout.LayoutParams;
            generateLayoutParams(attrs: any): android.widget.LinearLayout.LayoutParams;
            generateLayoutParams(params: android.view.ViewGroup.LayoutParams): android.widget.LinearLayout.LayoutParams;
        }

        namespace LinearLayout {
            class LayoutParams extends android.view.ViewGroup.MarginLayoutParams {
                gravity: number;
                weight: number;
                constructor(width: number, height: number);
                constructor(width: number, height: number, weight: number);
                constructor(source: android.view.ViewGroup.LayoutParams);
                constructor(source: android.view.ViewGroup.MarginLayoutParams);
            }
        }

        class FrameLayout extends android.view.ViewGroup {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);

            getMeasureAllChildren(): boolean;
            setMeasureAllChildren(measureAll: boolean): void;
            setForegroundGravity(foregroundGravity: number): void;
            generateDefaultLayoutParams(): android.widget.FrameLayout.LayoutParams;
            generateLayoutParams(attrs: any): android.widget.FrameLayout.LayoutParams;
        }

        namespace FrameLayout {
            class LayoutParams extends android.view.ViewGroup.MarginLayoutParams {
                gravity: number;
                constructor(width: number, height: number);
                constructor(width: number, height: number, gravity: number);
                constructor(source: android.view.ViewGroup.LayoutParams);
                constructor(source: android.view.ViewGroup.MarginLayoutParams);
            }
        }

        class ScrollView extends android.widget.FrameLayout {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);

            addView(child: android.view.View): void;
            addView(child: android.view.View, index: number): void;
            addView(child: android.view.View, params: android.view.ViewGroup.LayoutParams): void;
            addView(child: android.view.View, index: number, params: android.view.ViewGroup.LayoutParams): void;
            scrollTo(x: number, y: number): void;
            smoothScrollTo(x: number, y: number): void;
            smoothScrollBy(dx: number, dy: number): void;
            fullScroll(direction: number): boolean;
            pageScroll(direction: number): boolean;
            arrowScroll(direction: number): boolean;
            fling(velocityY: number): void;
            setFillViewport(fillViewport: boolean): void;
            isFillViewport(): boolean;
            setSmoothScrollingEnabled(enabled: boolean): void;
            setEdgeEffectColor(color: number): void;
            getMaxScrollAmount(): number;
            requestChildRectangleOnScreen(child: android.view.View, rectangle: android.graphics.Rect, immediate: boolean): boolean;
            setOverScrollMode(mode: number): void;
        }

        class ImageView extends android.view.View {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);
            constructor(context: android.content.Context, attrs: any, defStyleAttr: number);

            setImageResource(resId: number): void;
            setImageDrawable(drawable: android.graphics.drawable.Drawable | null): void;
            setImageBitmap(bitmap: android.graphics.Bitmap | null): void;
            setImageURI(uri: android.net.Uri | null): void;
            setImageAlpha(alpha: number): void;
            getImageAlpha(): number;
            setColorFilter(color: number): void;
            clearColorFilter(): void;
            setScaleType(scaleType: any): void;
            getScaleType(): any;
            setAdjustViewBounds(adjustViewBounds: boolean): void;
            setCropToPadding(cropToPadding: boolean): void;
            setMaxWidth(maxWidth: number): void;
            setMaxHeight(maxHeight: number): void;
            setImageLevel(level: number): void;
            getDrawable(): android.graphics.drawable.Drawable | null;
            setImageTintList(tint: android.content.res.ColorStateList | null): void;
        }

        class ProgressBar extends android.view.View {
            constructor(context: android.content.Context);
            constructor(context: android.content.Context, attrs: any);

            getMax(): number;
            setMax(max: number): void;
            getProgress(): number;
            setProgress(progress: number): void;
            getSecondaryProgress(): number;
            setSecondaryProgress(secondaryProgress: number): void;
            setIndeterminate(indeterminate: boolean): void;
            isIndeterminate(): boolean;
            setProgressDrawable(drawable: android.graphics.drawable.Drawable): void;
            setIndeterminateDrawable(drawable: android.graphics.drawable.Drawable): void;
        }

        class Toast extends java.lang.Object {
            static LENGTH_SHORT: number;
            static LENGTH_LONG: number;

            static makeText(context: android.content.Context, text: string, duration: number): Toast;
            static makeText(context: android.content.Context, resId: number, duration: number): Toast;

            show(): void;
            cancel(): void;
            setText(text: string): void;
            setText(resId: number): void;
            setDuration(duration: number): void;
            getDuration(): number;
            setGravity(gravity: number, xOffset: number, yOffset: number): void;
            setMargin(horizontalMargin: number, verticalMargin: number): void;
            setView(view: android.view.View | null): void;
            getView(): android.view.View | null;
        }

        class CheckBox extends android.widget.CompoundButton {
        }

        class CompoundButton extends android.widget.Button {
            isChecked(): boolean;
            setChecked(checked: boolean): void;
            toggle(): void;
            setOnCheckedChangeListener(listener: any): void;
        }

        class Switch extends android.widget.CompoundButton {
            setTextOn(text: string): void;
            setTextOff(text: string): void;
            getTextOn(): string;
            getTextOff(): string;
        }
    }
}

/* ------------------------------------------------------------------ */
/* AndroidX                                                            */
/* ------------------------------------------------------------------ */

declare namespace androidx {

    namespace core.app {
        /** androidx.core.app.ComponentActivity：androidx.activity.ComponentActivity 的父类 */
        class ComponentActivity extends android.app.Activity {
        }
    }

    namespace activity {
        /**
         * 宿主前台 Activity 的实际类型（getActivity() 的返回类型）。
         * 继承自 androidx.core.app.ComponentActivity（→ android.app.Activity → android.content.Context）。
         */
        class ComponentActivity extends androidx.core.app.ComponentActivity {
            getLifecycle(): any;
            getViewModelStore(): any;
            getOnBackPressedDispatcher(): any;
            getSavedStateRegistry(): any;
            getActivityResultRegistry(): any;
            getFullyDrawnReporter(): any;
            registerForActivityResult(contract: any, callback: any): any;
            peekAvailableContext(): android.content.Context;
            initializeViewTreeOwners(): void;
            addOnContextAvailableListener(listener: any): void;
            removeOnContextAvailableListener(listener: any): void;
            addMenuProvider(provider: any): void;
            removeMenuProvider(provider: any): void;
            invalidateMenu(): void;
            reportFullyDrawn(): void;
            getLastCustomNonConfigurationInstance(): any;
            onRetainCustomNonConfigurationInstance(): any;
        }
    }

    namespace core.content {
        /** androidx.core.content.ContextCompat（宿主内置，可在 Packages.androidx.core.content.ContextCompat 取用） */
        class ContextCompat {
            static checkSelfPermission(context: android.content.Context, permission: string): number;
            static getDrawable(context: android.content.Context, resId: number): android.graphics.drawable.Drawable | null;
            static getColor(context: android.content.Context, resId: number): number;
            static getColorStateList(context: android.content.Context, resId: number): android.content.res.ColorStateList | null;
            static startForegroundService(context: android.content.Context, intent: android.content.Intent): void;
            static registerReceiver(context: android.content.Context, receiver: any, filter: any, flags: number): android.content.Intent | null;
            static getMainExecutor(context: android.content.Context): any;
        }
    }
}
