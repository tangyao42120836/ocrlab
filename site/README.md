# OCR Lab V0.2
## 部署到 GitHub Pages
解压 ZIP，新建独立仓库，将 index.html、app.js、sw.js、.nojekyll、vendor 和 tests 等内容原样放在仓库根目录并提交。Settings → Pages → Deploy from a branch → main → / (root) → Save。部署成功后用 Safari 打开仓库的 HTTPS Pages 地址。无需 npm、API 密钥或后端。本地可在解压目录执行 python3 -m http.server 8000，访问 http://localhost:8000/。不要双击 HTML。
## 操作和数据
选择订单图片或内置脱敏样本，选原图或灰度增强，分别运行或依次对比。增强保持原尺寸。Tesseract 提供三种布局。卡片保留引擎原始顺序。坐标以解码后的图片左上角为原点，单位为像素，Tesseract 使用行外接框，Paddle 使用行四边形。分数沿用两套引擎各自的尺度。识别包含引擎内部预处理和解码，页面灰度转换不计入。加载时间涵盖脚本、模型获取和引擎初始化；同页再次运行复用实例。可选粘贴同图快捷指令文本，导出 JSON 包含当前图片各轮结果、参数、坐标及计时。换图或刷新清空本页记录。
## 本地处理与缓存
依赖、WASM 和权重随包提供，页面只向本站请求静态文件。用户选择的图片始终在浏览器处理。HTTPS 下 Service Worker 按需缓存 vendor 资源；Tesseract 另有 IndexedDB 语言缓存。浏览器可能清理缓存。首次加载整个引擎仍需要网络。包内 tests/order.png 已遮挡收货区，可公开部署；不要将自己的未脱敏截图或结果 JSON 提交至公开仓库。
## 技术来源
- Tesseract.js 6.0.1，tesseract.js-core 6.0.0，chi_sim + eng 的 best_int 权重。https://github.com/naptha/tesseract.js/blob/master/docs/api.md
- PaddleOCR.js 0.4.2，官方 PP-OCRv5_mobile_det / rec 的 ONNX tar。SDK 入口的包导入已改为随包文件和浏览器全局对象。https://www.paddleocr.ai/latest/en/version3.x/inference_deployment/cross_platform/browser.html
- ONNX Runtime Web 1.22.0，WASM 单线程；OpenCV.js 4.10.0-release.1，js-yaml 4.1.0，clipper-lib 6.4.2。https://onnxruntime.ai/docs/tutorials/web/deploy.html
## iPhone 对照实验
在同一台 iPhone 用同一张订单跑快捷指令、网页原图和灰度增强。分别记录首次和复跑耗时、需手改的商品名及规格、错配的行、整段流程的操作时间。首次联网、刷新后的缓存加载和同页复跑是三种不同条件。原生基线需自行粘贴，网页不调用快捷指令。结果及本次验证范围见 TEST-REPORT.md。

上传时一并保留根目录 styles.css。默认选中原图，点击“开始识别 · Tesseract”即可。蓝本样例可用“使用脱敏盒马样本”加载。Tesseract 推理阶段显示引擎回报的百分比；PaddleOCR 显示加载、推理和完成阶段，不估算百分比。Paddle 中文字符表位于 vendor/rec.tar 的 inference.yml 内，随识别模型一起加载。
