/** @type {import('next').NextConfig} */
const nextConfig = {
  // 서버 기능이 없는 앱이라 정적 파일(out 폴더)로 내보낸다. Netlify·Cloudflare Pages 등 어디든 올릴 수 있다
  output: "export",
};

export default nextConfig;
