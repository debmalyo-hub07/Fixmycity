export default {
  poweredByHeader:false,
  devIndicators:false,
  serverExternalPackages:['sharp','file-type','@node-rs/argon2','better-auth','pg','nodemailer','@simplewebauthn/server','google-auth-library'],
  async headers(){
    return [{source:'/:path*',headers:[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Referrer-Policy',value:'no-referrer'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}
    ]},{source:'/report',headers:[{key:'Permissions-Policy',value:'camera=(self), microphone=(self), geolocation=(self)'}]}]
  }
}
