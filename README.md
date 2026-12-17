# OCR Lab V0.2 网页上传版
使用独立的 GitHub 公开仓库（main 分支）。Settings → Pages → Source 先选 GitHub Actions。
把解压后这一层的 .github、site、prepare.sh、dependencies.tsv 和 README.md 上传到仓库根目录并提交。Mac Finder 用 Command + Shift + . 显示 .github。若网页上传忽略隐藏目录，使用 Add file → Create new file，在名称栏输入 .github/workflows/pages.yml，将包中对应文件的内容粘贴后提交。
Actions → Publish OCR Lab 显示绿色后，在 Settings → Pages 打开网址。无需本地命令。若先提交再启用 Pages，可在 Actions 重跑工作流。模型由工作流下载并核对 SHA-256 后连同网页发布。订单图片仅在浏览器内处理。
