# Giấy phép mã của bên thứ ba

## Thư viện trong `js/vendor/`

| Thư viện | Bản | Giấy phép | Dùng để |
|---|---|---|---|
| [SheetJS](https://sheetjs.com/) (`xlsx.full.min.js`) | 0.20.3 | Apache-2.0 | Đọc, ghi Excel ở trang nhân sự |
| [MSAL Browser](https://github.com/AzureAD/microsoft-authentication-library-for-js) (`msal-browser.min.js`) | 3.30.0 | MIT | Đồng bộ SharePoint ở Lịch giảng dạy |
| [JSZip](https://stuk.github.io/jszip/) | 3.10.1 | MIT | Tải nhiều ảnh thành một tệp zip |
| [Chart.js](https://www.chartjs.org/) | 4.4.4 | MIT | Biểu đồ |

SheetJS chỉ phát hành bản mới ở `cdn.sheetjs.com`. Bản trên npm dừng ở 0.18.5 và có lỗ hổng, đừng lấy lại từ đó.

## Ảnh trong `img/san3d/`

Nguồn: Poly Haven (https://polyhaven.com), giấy phép CC0, không cần ghi công. Ba ảnh trời: `troi-ngay` (Kloofendal 48d Partly Cloudy), `troi-chieu` (Belfast Sunset), `troi-am` (Kloofendal Overcast), lấy nửa trên, thu còn 2048 × 512.

## anime-pilot

Nguồn: https://github.com/andrewtdiz/anime-pilot
Dùng ở: `js/arena/san3d/s3-dau.js` (vẽ mắt bằng shader, vệt sáng tóc), `js/arena/san3d/s3-nguoi.js` (lò xo tóc, váy). Đã viết lại, không dùng mô hình hay ảnh của dự án đó.

```text
MIT License

Copyright (c) 2026 Andrew DiZenzo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
