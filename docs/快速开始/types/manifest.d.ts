/**
 * VFManager 扩展 manifest.json 类型声明
 *
 * 用于在编写 manifest.json 时获得字段提示（配合编辑器 JSON 校验或 TS import）。
 * 说明：各字段的最终取值以应用内解析器为准，缺失字段按缺省规则处理。
 */

/** manifest.json 中单个设置项的声明 */
interface VfmManifestSetting {
    /**
     * 设置控件类型：
     * - "string"  文本输入
     * - "switch"  开关（boolean）
     * - "number"  数值（整数/小数均可）
     * - "select"  单选
     * - "button"  按钮
     */
    type?: "string" | "switch" | "number" | "select" | "button" | string;

    /**
     * 默认值：
     * - switch 为 boolean
     * - number 为数值
     * - select 多选（single:false）时允许是字符串数组
     * - 其余为字符串
     */
    default?: string | number | boolean | string[];

    /** 设置项说明（在应用的扩展设置页展示） */
    description?: string;

    /**
     * select 的候选值列表（按声明顺序渲染）
     */
    options?: string[];

    /**
     * select 是否单选，缺省 true。
     * false 时渲染为多选（复选框），default 允许是字符串数组
     */
    single?: boolean;

    /**
     * 下限，含义随 type 不同：
     * - select 多选：最少选择的项数（整数）
     * - number：可输入的最小值（可为小数）
     * 缺省不限制
     */
    min?: number;

    /**
     * 上限，含义随 type 不同：
     * - select 多选：最多选择的项数（整数）
     * - number：可输入的最大值（可为小数）
     * 缺省不限制
     */
    max?: number;

    /**
     * number 的数值类型（仅 type 为 number 时生效）：
     * "short" | "int" | "long" | "float" | "double"
     * 缺省按 default 推断（含小数为 double，否则 int）；也兼容 dataType 写法
     */
    "data-type"?: "short" | "int" | "long" | "float" | "double" | string;

    /** button 的显示文案（缺省回退为键名） */
    label?: string;

    /** button 点击时在该扩展作用域内执行的 JS 代码 */
    action?: string;
}

/**
 * manifest.json 支持的权限名。
 * 运行时权限模型会依据该声明限制扩展可用能力，未声明的权限将被拒绝。
 */
type VfmPermission =
    | "INTERNET"
    | "READ_FILE"
    | "WRITE_FILE"
    | "UI_READ"
    | "UI_UPDATE"
    | "ADB_SHELL";

/**
 * 扩展清单（manifest.json 根对象）。
 */
interface VfmManifest {
    /** 扩展显示名（必填） */
    name: string;

    /** 版本号，如 "1.0.0" */
    version?: string;

    /** 扩展描述 */
    description?: string;

    /** 作者 */
    author?: string;

    /** 图标相对路径（相对于扩展根目录），如 "icon.png" */
    icon?: string;

    /**
     * 入口脚本相对路径，缺省为 "src/main.js"
     */
    main?: string;

    /**
     * 权限声明：取值大小写不敏感，运行时会归一化为标准大写名；
     * 未识别的条目会被忽略。
     */
    permissions?: VfmPermission[];

    /**
     * 依赖库条目列表，每条支持以下形式：
     * - "jar:名字"      JAR 依赖（尝试 DexClassLoader 加载）
     * - "js:相对路径"   扩展内 JS 依赖（按顺序先于入口求值）
     * - "相对路径"      扩展内本地依赖文件
     * - "http(s) URL"   远程依赖（安装时下载到本地缓存）
     */
    lib?: string[];

    /**
     * 扩展设置声明：键名为设置键，值为控件配置。
     * 运行时通过全局 Settings.get/set/reset 访问。
     */
    settings?: {
        [key: string]: VfmManifestSetting;
    };
}
