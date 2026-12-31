import{e as Yt,f as er}from"./cm-chunk-3QCH25ML.js";import{A as Zt,B as we,C as Xt,b as Vt,c as Bt,e as $t,n as Ut,o as qt,q as Wt,r as Gt,s as Qt,t as rt,u as Ve,v as Ht,w as nt,x as it,y as ot,z as Jt}from"./cm-chunk-VJIGS5SJ.js";import{D as te,E as Et,G as zt,I as Lt,Q as Mt,R as Dt,S as Ct,T as At,aa as w,ia as Ot,k as _t,m as Te,o as Tt,r as tt,ra as Rt,u as Nt,va as Pt,wa as jt,xa as Ft,y as It,z as Ke,za as Kt}from"./cm-chunk-DAKL345F.js";function ct(t,n,a,s,c,y){this.indented=t,this.column=n,this.type=a,this.info=s,this.align=c,this.prev=y}function Be(t,n,a,s){var c=t.indented;return t.context&&t.context.type=="statement"&&a!="statement"&&(c=t.context.indented),t.context=new ct(c,n,a,s,null,t.context)}function Ne(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function tr(t,n,a){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,a))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function at(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function J(t){var n=t.statementIndentUnit,a=t.dontAlignCalls,s=t.keywords||{},c=t.types||{},y=t.builtin||{},_=t.blockKeywords||{},A=t.defKeywords||{},O=t.atoms||{},j=t.hooks||{},q=t.multiLineStrings,$=t.indentStatements!==!1,E=t.indentSwitch!==!1,R=t.namespaceSeparator,X=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,U=t.numberStart||/[\d\.]/,F=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,W=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,p=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,D=t.isReservedIdentifier||!1,T,v;function K(h,u){var b=h.next();if(j[b]){var d=j[b](h,u);if(d!==!1)return d}if(b=='"'||b=="'")return u.tokenize=l(b),u.tokenize(h,u);if(U.test(b)){if(h.backUp(1),h.match(F))return"number";h.next()}if(X.test(b))return T=b,null;if(b=="/"){if(h.eat("*"))return u.tokenize=k,k(h,u);if(h.eat("/"))return h.skipToEnd(),"comment"}if(W.test(b)){for(;!h.match(/^\/[\/*]/,!1)&&h.eat(W););return"operator"}if(h.eatWhile(p),R)for(;h.match(R);)h.eatWhile(p);var z=h.current();return ae(s,z)?(ae(_,z)&&(T="newstatement"),ae(A,z)&&(v=!0),"keyword"):ae(c,z)?"type":ae(y,z)||D&&D(z)?(ae(_,z)&&(T="newstatement"),"builtin"):ae(O,z)?"atom":"variable"}function l(h){return function(u,b){for(var d=!1,z,G=!1;(z=u.next())!=null;){if(z==h&&!d){G=!0;break}d=!d&&z=="\\"}return(G||!(d||q))&&(b.tokenize=null),"string"}}function k(h,u){for(var b=!1,d;d=h.next();){if(d=="/"&&b){u.tokenize=null;break}b=d=="*"}return"comment"}function i(h,u){t.typeFirstDefinitions&&h.eol()&&at(u.context)&&(u.typeAtEndOfLine=tr(h,u,h.pos))}return{name:t.name,startState:function(h){return{tokenize:null,context:new ct(-h,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(h,u){var b=u.context;if(h.sol()&&(b.align==null&&(b.align=!1),u.indented=h.indentation(),u.startOfLine=!0),h.eatSpace())return i(h,u),null;T=v=null;var d=(u.tokenize||K)(h,u);if(d=="comment"||d=="meta")return d;if(b.align==null&&(b.align=!0),T==";"||T==":"||T==","&&h.match(/^\s*(?:\/\/.*)?$/,!1))for(;u.context.type=="statement";)Ne(u);else if(T=="{")Be(u,h.column(),"}");else if(T=="[")Be(u,h.column(),"]");else if(T=="(")Be(u,h.column(),")");else if(T=="}"){for(;b.type=="statement";)b=Ne(u);for(b.type=="}"&&(b=Ne(u));b.type=="statement";)b=Ne(u)}else T==b.type?Ne(u):$&&((b.type=="}"||b.type=="top")&&T!=";"||b.type=="statement"&&T=="newstatement")&&Be(u,h.column(),"statement",h.current());if(d=="variable"&&(u.prevToken=="def"||t.typeFirstDefinitions&&tr(h,u,h.start)&&at(u.context)&&h.match(/^\s*\(/,!1))&&(d="def"),j.token){var z=j.token(h,u,d);z!==void 0&&(d=z)}return d=="def"&&t.styleDefs===!1&&(d="variable"),u.startOfLine=!1,u.prevToken=v?"def":d||T,i(h,u),d},indent:function(h,u,b){if(h.tokenize!=K&&h.tokenize!=null||h.typeAtEndOfLine&&at(h.context))return null;var d=h.context,z=u&&u.charAt(0),G=z==d.type;if(d.type=="statement"&&z=="}"&&(d=d.prev),t.dontIndentStatements)for(;d.type=="statement"&&t.dontIndentStatements.test(d.info);)d=d.prev;if(j.indent){var Me=j.indent(h,d,u,b.unit);if(typeof Me=="number")return Me}var ne=d.prev&&d.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(z)){for(;d.type!="top"&&d.type!="}";)d=d.prev;return d.indented}return d.type=="statement"?d.indented+(z=="{"?0:n||b.unit):d.align&&(!a||d.type!=")")?d.column+(G?0:1):d.type==")"&&!G?d.indented+(n||b.unit):d.indented+(G?0:b.unit)+(!G&&ne&&!/^(?:case|default)\b/.test(u)?b.unit:0)},languageData:{indentOnInput:E?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(s).concat(Object.keys(c)).concat(Object.keys(y)).concat(Object.keys(O)),...t.languageData}}}function g(t){for(var n={},a=t.split(" "),s=0;s<a.length;++s)n[a[s]]=!0;return n}function ae(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var Ee="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",ir="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",or="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",ar="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",en=g("int long char short double float unsigned signed void bool"),tn=g("SEL instancetype id Class Protocol BOOL");function ze(t){return ae(en,t)||/.+_t$/.test(t)}function lr(t){return ze(t)||ae(tn,t)}var Le="case do else for if switch while struct enum union",Ue="struct enum union";function ue(t,n){if(!n.startOfLine)return!1;for(var a,s=null;a=t.peek();){if(a=="\\"&&t.match(/^.$/)){s=ue;break}else if(a=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=s,"meta"}function qe(t,n){return n.prevToken=="type"?"type":!1}function We(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function P(t){return t.eatWhile(/[\w\.']/),"number"}function se(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var a=t.match(/^"([^\s\\()]{0,16})\(/);return a?(n.cpp11RawStringDelim=a[1],n.tokenize=nr,nr(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function cr(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function rr(t,n){for(var a;(a=t.next())!=null;)if(a=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function nr(t,n){var a=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),s=t.match(new RegExp(".*?\\)"+a+'"'));return s?n.tokenize=null:t.skipToEnd(),"string"}var sr=J({name:"c",keywords:g(Ee),types:ze,blockKeywords:g(Le),defKeywords:g(Ue),typeFirstDefinitions:!0,atoms:g("NULL true false"),isReservedIdentifier:We,hooks:{"#":ue,"*":qe}}),mn=J({name:"cpp",keywords:g(Ee+" "+ir),types:ze,blockKeywords:g(Le+" class try catch"),defKeywords:g(Ue+" class namespace"),typeFirstDefinitions:!0,atoms:g("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:We,hooks:{"#":ue,"*":qe,u:se,U:se,L:se,R:se,0:P,1:P,2:P,3:P,4:P,5:P,6:P,7:P,8:P,9:P,token:function(t,n,a){if(a=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&cr(t.current()))return"def"}},namespaceSeparator:"::"}),hn=J({name:"java",keywords:g("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:g("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:g("catch class do else finally for if switch try while"),defKeywords:g("class interface enum @interface"),typeFirstDefinitions:!0,atoms:g("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=fr,n.tokenize(t,n)):!1}}}),ur=J({name:"csharp",keywords:g("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:g("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:g("catch class do else finally for foreach if struct switch try while"),defKeywords:g("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:g("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=rr,rr(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function fr(t,n){for(var a=!1;!t.eol();){if(!a&&t.match('"""')){n.tokenize=null;break}a=t.next()=="\\"&&!a}return"string"}function Ie(t){return function(n,a){for(var s;s=n.next();)if(s=="*"&&n.eat("/"))if(t==1){a.tokenize=null;break}else return a.tokenize=Ie(t-1),a.tokenize(n,a);else if(s=="/"&&n.eat("*"))return a.tokenize=Ie(t+1),a.tokenize(n,a);return"comment"}}var gn=J({name:"scala",keywords:g("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:g("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:g("catch class enum do else finally for forSome if match switch try while"),defKeywords:g("class enum def object package trait type val var"),atoms:g("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=fr,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var a=n.context;return a.type=="}"&&a.align&&t.eat(">")?(n.context=new ct(a.indented,a.column,a.type,a.info,null,a.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Ie(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function rn(t){return function(n,a){for(var s=!1,c,y=!1;!n.eol();){if(!t&&!s&&n.match('"')){y=!0;break}if(t&&n.match('"""')){y=!0;break}c=n.next(),!s&&c=="$"&&n.match("{")&&n.skipTo("}"),s=!s&&c=="\\"&&!t}return(y||!t)&&(a.tokenize=null),"string"}}var dr=J({name:"kotlin",keywords:g("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:g("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:g("catch class do else finally for if where try while enum"),defKeywords:g("class val var object interface fun"),atoms:g("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=rn(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=Ie(1),n.tokenize(t,n)):!1},indent:function(t,n,a,s){var c=a&&a.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&a=="")return t.indented;if(t.prevToken=="operator"&&a!="}"&&t.context.type!="}"||t.prevToken=="variable"&&c=="."||(t.prevToken=="}"||t.prevToken==")")&&c==".")return s*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(a||"").charAt(0)?0:s)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),yn=J({name:"shader",keywords:g("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:g("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:g("for while do if else struct"),builtin:g("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:g("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":ue}}),kn=J({name:"nesc",keywords:g(Ee+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:ze,blockKeywords:g(Le),atoms:g("null true false"),hooks:{"#":ue}}),bn=J({name:"objectivec",keywords:g(Ee+" "+or),types:lr,builtin:g(ar),blockKeywords:g(Le+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:g(Ue+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:g("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:We,hooks:{"#":ue,"*":qe}}),wn=J({name:"objectivecpp",keywords:g(Ee+" "+or+" "+ir),types:lr,builtin:g(ar),blockKeywords:g(Le+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:g(Ue+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:g("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:We,hooks:{"#":ue,"*":qe,u:se,U:se,L:se,R:se,0:P,1:P,2:P,3:P,4:P,5:P,6:P,7:P,8:P,9:P,token:function(t,n,a){if(a=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&cr(t.current()))return"def"}},namespaceSeparator:"::"}),vn=J({name:"squirrel",keywords:g("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:ze,blockKeywords:g("case catch class else for foreach if switch try while"),defKeywords:g("function local class"),typeFirstDefinitions:!0,atoms:g("true false null"),hooks:{"#":ue}}),$e=null;function pr(t){return function(n,a){for(var s=!1,c,y=!1;!n.eol();){if(!s&&n.match('"')&&(t=="single"||n.match('""'))){y=!0;break}if(!s&&n.match("``")){$e=pr(t),y=!0;break}c=n.next(),s=t=="single"&&!s&&c=="\\"}return y&&(a.tokenize=null),"string"}}var xn=J({name:"ceylon",keywords:g("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:g("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:g("class dynamic function interface module object package value"),builtin:g("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:g("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=pr(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!$e||!t.match("`")?!1:(n.tokenize=$e,$e=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,a){if((a=="variable"||a=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function nn(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function mr(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function on(t){return t.interpolationStack?t.interpolationStack.length:0}function lt(t,n,a,s){var c=!1;if(n.eat(t))if(n.eat(t))c=!0;else return"string";function y(_,A){for(var O=!1;!_.eol();){if(!s&&!O&&_.peek()=="$")return nn(A),A.tokenize=an,"string";var j=_.next();if(j==t&&!O&&(!c||_.match(t+t))){A.tokenize=null;break}O=!s&&!O&&j=="\\"}return"string"}return a.tokenize=y,y(n,a)}function an(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=ln,null}function ln(t,n){return t.eatWhile(/[\w_]/),n.tokenize=mr(n),"variable"}var Sn=J({name:"dart",keywords:g("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:g("try catch finally do else for if switch while"),builtin:g("void bool num int double dynamic var String Null Never"),atoms:g("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return lt("'",t,n,!1)},'"':function(t,n){return lt('"',t,n,!1)},r:function(t,n){var a=t.peek();return a=="'"||a=='"'?lt(t.next(),t,n,!0):!1},"}":function(t,n){return on(n)>0?(n.tokenize=mr(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Ie(1),n.tokenize(t,n)):!1},token:function(t,n,a){if(a=="variable"){var s=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(s.test(t.current()))return"type"}}}});function Ge(t){var n=t.statementIndent,a=t.jsonld,s=t.json||a,c=t.typescript,y=t.wordCharacters||/[\w$\xa1-\uffff]/,_=(function(){function e(H){return{type:H,style:"keyword"}}var r=e("keyword a"),o=e("keyword b"),f=e("keyword c"),m=e("keyword d"),I=e("operator"),M={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:o,do:o,try:o,finally:o,return:m,break:m,continue:m,new:e("new"),delete:f,void:f,throw:f,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:I,typeof:I,instanceof:I,true:M,false:M,null:M,undefined:M,NaN:M,Infinity:M,this:e("this"),class:e("class"),super:e("atom"),yield:f,export:e("export"),import:e("import"),extends:f,await:f}})(),A=/[+\-*&%=<>!?|~^@]/,O=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function j(e){for(var r=!1,o,f=!1;(o=e.next())!=null;){if(!r){if(o=="/"&&!f)return;o=="["?f=!0:f&&o=="]"&&(f=!1)}r=!r&&o=="\\"}}var q,$;function E(e,r,o){return q=e,$=o,r}function R(e,r){var o=e.next();if(o=='"'||o=="'")return r.tokenize=X(o),r.tokenize(e,r);if(o=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return E("number","number");if(o=="."&&e.match(".."))return E("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(o))return E(o);if(o=="="&&e.eat(">"))return E("=>","operator");if(o=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return E("number","number");if(/\d/.test(o))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),E("number","number");if(o=="/")return e.eat("*")?(r.tokenize=U,U(e,r)):e.eat("/")?(e.skipToEnd(),E("comment","comment")):Yr(e,r,1)?(j(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),E("regexp","string.special")):(e.eat("="),E("operator","operator",e.current()));if(o=="`")return r.tokenize=F,F(e,r);if(o=="#"&&e.peek()=="!")return e.skipToEnd(),E("meta","meta");if(o=="#"&&e.eatWhile(y))return E("variable","property");if(o=="<"&&e.match("!--")||o=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),E("comment","comment");if(A.test(o))return(o!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(o=="!"||o=="=")&&e.eat("="):/[<>*+\-|&?]/.test(o)&&(e.eat(o),o==">"&&e.eat(o))),o=="?"&&e.eat(".")?E("."):E("operator","operator",e.current());if(y.test(o)){e.eatWhile(y);var f=e.current();if(r.lastType!="."){if(_.propertyIsEnumerable(f)){var m=_[f];return E(m.type,m.style,f)}if(f=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return E("async","keyword",f)}return E("variable","variable",f)}}function X(e){return function(r,o){var f=!1,m;if(a&&r.peek()=="@"&&r.match(O))return o.tokenize=R,E("jsonld-keyword","meta");for(;(m=r.next())!=null&&!(m==e&&!f);)f=!f&&m=="\\";return f||(o.tokenize=R),E("string","string")}}function U(e,r){for(var o=!1,f;f=e.next();){if(f=="/"&&o){r.tokenize=R;break}o=f=="*"}return E("comment","comment")}function F(e,r){for(var o=!1,f;(f=e.next())!=null;){if(!o&&(f=="`"||f=="$"&&e.eat("{"))){r.tokenize=R;break}o=!o&&f=="\\"}return E("quasi","string.special",e.current())}var W="([{}])";function p(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var o=e.string.indexOf("=>",e.start);if(!(o<0)){if(c){var f=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,o));f&&(o=f.index)}for(var m=0,I=!1,M=o-1;M>=0;--M){var H=e.string.charAt(M),Z=W.indexOf(H);if(Z>=0&&Z<3){if(!m){++M;break}if(--m==0){H=="("&&(I=!0);break}}else if(Z>=3&&Z<6)++m;else if(y.test(H))I=!0;else if(/["'\/`]/.test(H))for(;;--M){if(M==0)return;var _e=e.string.charAt(M-1);if(_e==H&&e.string.charAt(M-2)!="\\"){M--;break}}else if(I&&!m){++M;break}}I&&!m&&(r.fatArrowAt=M)}}var D={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function T(e,r,o,f,m,I){this.indented=e,this.column=r,this.type=o,this.prev=m,this.info=I,f!=null&&(this.align=f)}function v(e,r){for(var o=e.localVars;o;o=o.next)if(o.name==r)return!0;for(var f=e.context;f;f=f.prev)for(var o=f.vars;o;o=o.next)if(o.name==r)return!0}function K(e,r,o,f,m){var I=e.cc;for(l.state=e,l.stream=m,l.marked=null,l.cc=I,l.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var M=I.length?I.pop():s?C:V;if(M(o,f)){for(;I.length&&I[I.length-1].lex;)I.pop()();return l.marked?l.marked:o=="variable"&&v(e,f)?"variableName.local":r}}}var l={state:null,column:null,marked:null,cc:null};function k(){for(var e=arguments.length-1;e>=0;e--)l.cc.push(arguments[e])}function i(){return k.apply(null,arguments),!0}function h(e,r){for(var o=r;o;o=o.next)if(o.name==e)return!0;return!1}function u(e){var r=l.state;if(l.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var o=b(e,r.context);if(o!=null){r.context=o;return}}else if(!h(e,r.localVars)){r.localVars=new G(e,r.localVars);return}}t.globalVars&&!h(e,r.globalVars)&&(r.globalVars=new G(e,r.globalVars))}function b(e,r){if(r)if(r.block){var o=b(e,r.prev);return o?o==r.prev?r:new z(o,r.vars,!0):null}else return h(e,r.vars)?r:new z(r.prev,new G(e,r.vars),!1);else return null}function d(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function z(e,r,o){this.prev=e,this.vars=r,this.block=o}function G(e,r){this.name=e,this.next=r}var Me=new G("this",new G("arguments",null));function ne(){l.state.context=new z(l.state.context,l.state.localVars,!1),l.state.localVars=Me}function De(){l.state.context=new z(l.state.context,l.state.localVars,!0),l.state.localVars=null}ne.lex=De.lex=!0;function Y(){l.state.localVars=l.state.context.vars,l.state.context=l.state.context.prev}Y.lex=!0;function S(e,r){var o=function(){var f=l.state,m=f.indented;if(f.lexical.type=="stat")m=f.lexical.indented;else for(var I=f.lexical;I&&I.type==")"&&I.align;I=I.prev)m=I.indented;f.lexical=new T(m,l.stream.column(),e,null,f.lexical,r)};return o.lex=!0,o}function x(){var e=l.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}x.lex=!0;function N(e){function r(o){return o==e?i():e==";"||o=="}"||o==")"||o=="]"?k():i(r)}return r}function V(e,r){return e=="var"?i(S("vardef",r),Ye,N(";"),x):e=="keyword a"?i(S("form"),He,V,x):e=="keyword b"?i(S("form"),V,x):e=="keyword d"?l.stream.match(/^\s*$/,!1)?i():i(S("stat"),he,N(";"),x):e=="debugger"?i(N(";")):e=="{"?i(S("}"),De,Oe,x,Y):e==";"?i():e=="if"?(l.state.lexical.info=="else"&&l.state.cc[l.state.cc.length-1]==x&&l.state.cc.pop()(),i(S("form"),He,V,x,yt)):e=="function"?i(ce):e=="for"?i(S("form"),De,kt,V,Y,x):e=="class"||c&&r=="interface"?(l.marked="keyword",i(S("form",e=="class"?e:r),wt,x)):e=="variable"?c&&r=="declare"?(l.marked="keyword",i(V)):c&&(r=="module"||r=="enum"||r=="type")&&l.stream.match(/^\s*\w/,!1)?(l.marked="keyword",r=="enum"?i(St):r=="type"?i(bt,N("operator"),L,N(";")):i(S("form"),ee,N("{"),S("}"),Oe,x,x)):c&&r=="namespace"?(l.marked="keyword",i(S("form"),C,V,x)):c&&r=="abstract"?(l.marked="keyword",i(V)):i(S("stat"),Ar):e=="switch"?i(S("form"),He,N("{"),S("}","switch"),De,Oe,x,x,Y):e=="case"?i(C,N(":")):e=="default"?i(N(":")):e=="catch"?i(S("form"),ne,zr,V,x,Y):e=="export"?i(S("stat"),Gr,x):e=="import"?i(S("stat"),Qr,x):e=="async"?i(V):r=="@"?i(C,V):k(S("stat"),C,N(";"),x)}function zr(e){if(e=="(")return i(me,N(")"))}function C(e,r){return dt(e,r,!1)}function Q(e,r){return dt(e,r,!0)}function He(e){return e!="("?k():i(S(")"),he,N(")"),x)}function dt(e,r,o){if(l.state.fatArrowAt==l.stream.start){var f=o?mt:pt;if(e=="(")return i(ne,S(")"),B(me,")"),x,N("=>"),f,Y);if(e=="variable")return k(ne,ee,N("=>"),f,Y)}var m=o?ge:de;return D.hasOwnProperty(e)?i(m):e=="function"?i(ce,m):e=="class"||c&&r=="interface"?(l.marked="keyword",i(S("form"),Wr,x)):e=="keyword c"||e=="async"?i(o?Q:C):e=="("?i(S(")"),he,N(")"),x,m):e=="operator"||e=="spread"?i(o?Q:C):e=="["?i(S("]"),Jr,x,m):e=="{"?xe(Ae,"}",null,m):e=="quasi"?k(Ce,m):e=="new"?i(Mr(o)):i()}function he(e){return e.match(/[;\}\)\],]/)?k():k(C)}function de(e,r){return e==","?i(he):ge(e,r,!1)}function ge(e,r,o){var f=o==!1?de:ge,m=o==!1?C:Q;if(e=="=>")return i(ne,o?mt:pt,Y);if(e=="operator")return/\+\+|--/.test(r)||c&&r=="!"?i(f):c&&r=="<"&&l.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(S(">"),B(L,">"),x,f):r=="?"?i(C,N(":"),m):i(m);if(e=="quasi")return k(Ce,f);if(e!=";"){if(e=="(")return xe(Q,")","call",f);if(e==".")return i(Or,f);if(e=="[")return i(S("]"),he,N("]"),x,f);if(c&&r=="as")return l.marked="keyword",i(L,f);if(e=="regexp")return l.state.lastType=l.marked="operator",l.stream.backUp(l.stream.pos-l.stream.start-1),i(m)}}function Ce(e,r){return e!="quasi"?k():r.slice(r.length-2)!="${"?i(Ce):i(he,Lr)}function Lr(e){if(e=="}")return l.marked="string.special",l.state.tokenize=F,i(Ce)}function pt(e){return p(l.stream,l.state),k(e=="{"?V:C)}function mt(e){return p(l.stream,l.state),k(e=="{"?V:Q)}function Mr(e){return function(r){return r=="."?i(e?Cr:Dr):r=="variable"&&c?i(Vr,e?ge:de):k(e?Q:C)}}function Dr(e,r){if(r=="target")return l.marked="keyword",i(de)}function Cr(e,r){if(r=="target")return l.marked="keyword",i(ge)}function Ar(e){return e==":"?i(x,V):k(de,N(";"),x)}function Or(e){if(e=="variable")return l.marked="property",i()}function Ae(e,r){if(e=="async")return l.marked="property",i(Ae);if(e=="variable"||l.style=="keyword"){if(l.marked="property",r=="get"||r=="set")return i(Rr);var o;return c&&l.state.fatArrowAt==l.stream.start&&(o=l.stream.match(/^\s*:\s*/,!1))&&(l.state.fatArrowAt=l.stream.pos+o[0].length),i(pe)}else{if(e=="number"||e=="string")return l.marked=a?"property":l.style+" property",i(pe);if(e=="jsonld-keyword")return i(pe);if(c&&d(r))return l.marked="keyword",i(Ae);if(e=="[")return i(C,ye,N("]"),pe);if(e=="spread")return i(Q,pe);if(r=="*")return l.marked="keyword",i(Ae);if(e==":")return k(pe)}}function Rr(e){return e!="variable"?k(pe):(l.marked="property",i(ce))}function pe(e){if(e==":")return i(Q);if(e=="(")return k(ce)}function B(e,r,o){function f(m,I){if(o?o.indexOf(m)>-1:m==","){var M=l.state.lexical;return M.info=="call"&&(M.pos=(M.pos||0)+1),i(function(H,Z){return H==r||Z==r?k():k(e)},f)}return m==r||I==r?i():o&&o.indexOf(";")>-1?k(e):i(N(r))}return function(m,I){return m==r||I==r?i():k(e,f)}}function xe(e,r,o){for(var f=3;f<arguments.length;f++)l.cc.push(arguments[f]);return i(S(r,o),B(e,r),x)}function Oe(e){return e=="}"?i():k(V,Oe)}function ye(e,r){if(c){if(e==":")return i(L);if(r=="?")return i(ye)}}function Pr(e,r){if(c&&(e==":"||r=="in"))return i(L)}function ht(e){if(c&&e==":")return l.stream.match(/^\s*\w+\s+is\b/,!1)?i(C,jr,L):i(L)}function jr(e,r){if(r=="is")return l.marked="keyword",i()}function L(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return l.marked="keyword",i(r=="typeof"?Q:L);if(e=="variable"||r=="void")return l.marked="type",i(ie);if(r=="|"||r=="&")return i(L);if(e=="string"||e=="number"||e=="atom")return i(ie);if(e=="[")return i(S("]"),B(L,"]",","),x,ie);if(e=="{")return i(S("}"),Je,x,ie);if(e=="(")return i(B(Xe,")"),Fr,ie);if(e=="<")return i(B(L,">"),L);if(e=="quasi")return k(Ze,ie)}function Fr(e){if(e=="=>")return i(L)}function Je(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Je):k(Se,Je)}function Se(e,r){if(e=="variable"||l.style=="keyword")return l.marked="property",i(Se);if(r=="?"||e=="number"||e=="string")return i(Se);if(e==":")return i(L);if(e=="[")return i(N("variable"),Pr,N("]"),Se);if(e=="(")return k(be,Se);if(!e.match(/[;\}\)\],]/))return i()}function Ze(e,r){return e!="quasi"?k():r.slice(r.length-2)!="${"?i(Ze):i(L,Kr)}function Kr(e){if(e=="}")return l.marked="string.special",l.state.tokenize=F,i(Ze)}function Xe(e,r){return e=="variable"&&l.stream.match(/^\s*[?:]/,!1)||r=="?"?i(Xe):e==":"?i(L):e=="spread"?i(Xe):k(L)}function ie(e,r){if(r=="<")return i(S(">"),B(L,">"),x,ie);if(r=="|"||e=="."||r=="&")return i(L);if(e=="[")return i(L,N("]"),ie);if(r=="extends"||r=="implements")return l.marked="keyword",i(L);if(r=="?")return i(L,N(":"),L)}function Vr(e,r){if(r=="<")return i(S(">"),B(L,">"),x,ie)}function Re(){return k(L,Br)}function Br(e,r){if(r=="=")return i(L)}function Ye(e,r){return r=="enum"?(l.marked="keyword",i(St)):k(ee,ye,le,Ur)}function ee(e,r){if(c&&d(r))return l.marked="keyword",i(ee);if(e=="variable")return u(r),i();if(e=="spread")return i(ee);if(e=="[")return xe($r,"]");if(e=="{")return xe(gt,"}")}function gt(e,r){return e=="variable"&&!l.stream.match(/^\s*:/,!1)?(u(r),i(le)):(e=="variable"&&(l.marked="property"),e=="spread"?i(ee):e=="}"?k():e=="["?i(C,N("]"),N(":"),gt):i(N(":"),ee,le))}function $r(){return k(ee,le)}function le(e,r){if(r=="=")return i(Q)}function Ur(e){if(e==",")return i(Ye)}function yt(e,r){if(e=="keyword b"&&r=="else")return i(S("form","else"),V,x)}function kt(e,r){if(r=="await")return i(kt);if(e=="(")return i(S(")"),qr,x)}function qr(e){return e=="var"?i(Ye,ke):e=="variable"?i(ke):k(ke)}function ke(e,r){return e==")"?i():e==";"?i(ke):r=="in"||r=="of"?(l.marked="keyword",i(C,ke)):k(C,ke)}function ce(e,r){if(r=="*")return l.marked="keyword",i(ce);if(e=="variable")return u(r),i(ce);if(e=="(")return i(ne,S(")"),B(me,")"),x,ht,V,Y);if(c&&r=="<")return i(S(">"),B(Re,">"),x,ce)}function be(e,r){if(r=="*")return l.marked="keyword",i(be);if(e=="variable")return u(r),i(be);if(e=="(")return i(ne,S(")"),B(me,")"),x,ht,Y);if(c&&r=="<")return i(S(">"),B(Re,">"),x,be)}function bt(e,r){if(e=="keyword"||e=="variable")return l.marked="type",i(bt);if(r=="<")return i(S(">"),B(Re,">"),x)}function me(e,r){return r=="@"&&i(C,me),e=="spread"?i(me):c&&d(r)?(l.marked="keyword",i(me)):c&&e=="this"?i(ye,le):k(ee,ye,le)}function Wr(e,r){return e=="variable"?wt(e,r):Pe(e,r)}function wt(e,r){if(e=="variable")return u(r),i(Pe)}function Pe(e,r){if(r=="<")return i(S(">"),B(Re,">"),x,Pe);if(r=="extends"||r=="implements"||c&&e==",")return r=="implements"&&(l.marked="keyword"),i(c?L:C,Pe);if(e=="{")return i(S("}"),oe,x)}function oe(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||c&&d(r))&&l.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return l.marked="keyword",i(oe);if(e=="variable"||l.style=="keyword")return l.marked="property",i(je,oe);if(e=="number"||e=="string")return i(je,oe);if(e=="[")return i(C,ye,N("]"),je,oe);if(r=="*")return l.marked="keyword",i(oe);if(c&&e=="(")return k(be,oe);if(e==";"||e==",")return i(oe);if(e=="}")return i();if(r=="@")return i(C,oe)}function je(e,r){if(r=="!"||r=="?")return i(je);if(e==":")return i(L,le);if(r=="=")return i(Q);var o=l.state.lexical.prev,f=o&&o.info=="interface";return k(f?be:ce)}function Gr(e,r){return r=="*"?(l.marked="keyword",i(et,N(";"))):r=="default"?(l.marked="keyword",i(C,N(";"))):e=="{"?i(B(vt,"}"),et,N(";")):k(V)}function vt(e,r){if(r=="as")return l.marked="keyword",i(N("variable"));if(e=="variable")return k(Q,vt)}function Qr(e){return e=="string"?i():e=="("?k(C):e=="."?k(de):k(Fe,xt,et)}function Fe(e,r){return e=="{"?xe(Fe,"}"):(e=="variable"&&u(r),r=="*"&&(l.marked="keyword"),i(Hr))}function xt(e){if(e==",")return i(Fe,xt)}function Hr(e,r){if(r=="as")return l.marked="keyword",i(Fe)}function et(e,r){if(r=="from")return l.marked="keyword",i(C)}function Jr(e){return e=="]"?i():k(B(Q,"]"))}function St(){return k(S("form"),ee,N("{"),S("}"),B(Zr,"}"),x,x)}function Zr(){return k(ee,le)}function Xr(e,r){return e.lastType=="operator"||e.lastType==","||A.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function Yr(e,r,o){return r.tokenize==R&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(o||0)))}return{name:t.name,startState:function(e){var r={tokenize:R,lastType:"sof",cc:[],lexical:new T(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new z(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),p(e,r)),r.tokenize!=U&&e.eatSpace())return null;var o=r.tokenize(e,r);return q=="comment"?o:(r.lastType=q=="operator"&&($=="++"||$=="--")?"incdec":q,K(r,o,q,$,e))},indent:function(e,r,o){if(e.tokenize==U||e.tokenize==F)return null;if(e.tokenize!=R)return 0;var f=r&&r.charAt(0),m=e.lexical,I;if(!/^\s*else\b/.test(r))for(var M=e.cc.length-1;M>=0;--M){var H=e.cc[M];if(H==x)m=m.prev;else if(H!=yt&&H!=Y)break}for(;(m.type=="stat"||m.type=="form")&&(f=="}"||(I=e.cc[e.cc.length-1])&&(I==de||I==ge)&&!/^[,\.=+\-*:?[\(]/.test(r));)m=m.prev;n&&m.type==")"&&m.prev.type=="stat"&&(m=m.prev);var Z=m.type,_e=f==Z;return Z=="vardef"?m.indented+(e.lastType=="operator"||e.lastType==","?m.info.length+1:0):Z=="form"&&f=="{"?m.indented:Z=="form"?m.indented+o.unit:Z=="stat"?m.indented+(Xr(e,r)?n||o.unit:0):m.info=="switch"&&!_e&&t.doubleIndentSwitch!=!1?m.indented+(/^(?:case|default)\b/.test(r)?o.unit:2*o.unit):m.align?m.column+(_e?0:1):m.indented+(_e?0:o.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:s?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var Tn=Ge({name:"javascript"}),Nn=Ge({name:"json",json:!0}),In=Ge({name:"json",jsonld:!0}),hr=Ge({name:"typescript",typescript:!0});var gr=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g;function yr(t,n){return n?sn(t):cn(t)}function cn(t){for(let n of["solve","main"]){let a=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!a)continue;let s=a.index+a[0].length;gr.lastIndex=s;let c=1,y=-1,_;for(;c&&(_=gr.exec(t));)_[0]==="{"?c++:_[0]==="}"&&!--c&&(y=_.index);if(!(y<0))return kr(t,s,y)}return-1}function sn(t){for(let n of["solve","main"]){let a=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!a)continue;let s=a.index+a[0].length,c=s;for(let y of t.slice(s+1).split(`
`)){if(y.trim()&&y.length-y.trimStart().length<=a[1].length)break;c+=y.length+1}return kr(t,s,Math.min(c,t.length))}return-1}function kr(t,n,a){let s=n,c=-1,y=-1,_=t.slice(n,a).split(`
`);for(let A=0;A<_.length;A++){let O=_[A],j=s+O.length;(A&&A<_.length-1||A&&O.trim())&&(O.trim()?/^\s*(return\b|pass\s*$)/.test(O)||(c=s+O.trimEnd().length):O&&y<0&&(y=j)),s=j+1}return y>=0?y:c>=0?c:n}var br=/Mac/.test(navigator.platform),wr=1e3,st=!1,vr=new WeakMap;function ut(t,n=!0){Zt(t),vr.get(t)?.(n)}function re(t,n={},...a){let s=document.createElement(t);for(let[c,y]of Object.entries(n))c in s?s[c]=y:s.setAttribute(c,y);return s.append(...a),s}function un(t){let n=Ve(t.state),a=(p,D,T)=>re("input",{type:"text",placeholder:p,"aria-label":p,value:D,spellcheck:!1,autocomplete:"off",...T?{"main-field":"true"}:{}}),s=a("Find",n.search,!0),c=a("Replace with",n.replace),y=re("output",{className:"cm-find-count","aria-live":"polite"}),_=(p,D,T)=>{let v=re("button",{type:"button",title:D,"aria-label":D,"aria-pressed":String(T),className:"cm-find-flag"},p);return v.onclick=()=>{v.setAttribute("aria-pressed",String(v.getAttribute("aria-pressed")!=="true")),E()},v},A=_("Aa","Match case",n.caseSensitive),O=_("ab","Whole word",n.wholeWord),j=_(".*","Regular expression",n.regexp),q=p=>p.getAttribute("aria-pressed")==="true",$=(p,D,T)=>{let v=re("button",{type:"button",title:D,"aria-label":D},p);return v.onclick=()=>{T(t),R()},v};function E(){let p=new Qt({search:s.value,replace:c.value,caseSensitive:q(A),wholeWord:q(O),regexp:q(j)});p.eq(Ve(t.state))||t.dispatch({effects:rt.of(p)}),R()}function R(){let p=Ve(t.state);if(W.classList.remove("cm-find-none"),!p.search)return y.textContent="",0;if(!p.valid)return y.textContent="Bad pattern",W.classList.add("cm-find-none"),0;let{from:D,to:T}=t.state.selection.main,v=p.getCursor(t.state),K=0,l=0;for(let k=v.next();!k.done&&K<wr;k=v.next())K++,k.value.from===D&&k.value.to===T&&(l=K);return y.textContent=K?(l?l+" of ":"")+K+(K===wr?"+":"")+(l?"":K===1?" match":" matches"):"No matches",W.classList.toggle("cm-find-none",!K),K}let X=re("button",{type:"button",className:"cm-find-more",title:br?"Replace (\u2318\u2325F)":"Replace (Ctrl+H)","aria-label":"Show replace"},"\u203A"),U=re("div",{className:"cm-find-row cm-find-second"},re("span",{className:"cm-find-field"},c),$("Replace","Replace this match",ot),$("Replace all","Replace every match",p=>{let D=R();D&&Jt(p)&&p.dom.dispatchEvent(new CustomEvent("verd:replaced",{bubbles:!0,detail:{total:D,text:c.value}}))}));function F(p,D){st=p,U.hidden=!p,X.setAttribute("aria-expanded",String(p)),D&&(p?c:s).focus()}X.onclick=()=>F(U.hidden,!0);let W=re("div",{className:"cm-find",role:"search","aria-label":"Find and replace"},re("div",{className:"cm-find-row"},X,re("span",{className:"cm-find-field"},s,A,O,j),y,$("\u2191","Previous match (Shift+Enter)",it),$("\u2193","Next match (Enter)",nt),$("\u2715","Close (Esc)",p=>{we(p),p.focus()})),U);return F(st),vr.set(t,p=>F(!0,p)),s.oninput=c.oninput=E,W.onkeydown=p=>{if(br?p.metaKey&&p.altKey&&p.code==="KeyF":p.ctrlKey&&p.key.toLowerCase()==="h")return p.preventDefault(),p.stopPropagation(),F(!0,!0);p.key==="Escape"?(p.preventDefault(),p.stopPropagation(),we(t),t.focus()):p.key==="Tab"&&!p.shiftKey&&p.target===s&&st?(p.preventDefault(),c.focus(),c.select()):p.key==="Enter"&&!p.ctrlKey&&!p.metaKey&&p.target.tagName==="INPUT"&&(p.preventDefault(),(p.target===c?ot:p.shiftKey?it:nt)(t),R())},{dom:W,top:!0,mount(){s.select(),R()},update(p){(p.docChanged||p.selectionSet)&&R();for(let D of p.transactions)for(let T of D.effects)T.is(rt)&&T.value.search!==s.value&&(s.value=T.value.search,R())}}}var xr=Gt({top:!0,createPanel:un});var Sr=Tt.define(),ft=class extends It{constructor(n,a){super(),this.severity=n,this.text=a}eq(n){return n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+this.severity,n.setAttribute("role","note"),n.textContent=this.text,n}},Qe=class extends Mt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},fn={error:new Qe("error"),warning:new Qe("warning")},dn=_t.define({create:()=>[],update(t,n){for(let a of n.effects)if(a.is(Sr))return a.value;return!n.docChanged||!t.length?t:t.filter(a=>{let s=n.startState.doc.lineAt(a.from);return!n.changes.touchesRange(s.from,s.to)}).map(a=>({...a,from:n.changes.mapPos(a.from,1)}))},provide:t=>[te.decorations.compute([t],n=>{let a=[];for(let s of n.field(t)){let c=n.doc.lineAt(s.from);a.push(Ke.line({class:"cm-diag-line cm-diag-"+s.severity}).range(c.from)),a.push(Ke.widget({widget:new ft(s.severity,s.message),block:!0,side:1}).range(c.to))}return Ke.set(a,!0)}),Dt.compute([t],n=>Nt.of(n.field(t).map(a=>fn[a.severity].range(a.from)),!0))]}),_r=dn;function Tr(t,n){let a=new Map;for(let c of n){if(!(c.line>=1)||c.line>t.doc.lines)continue;let y=c.severity==="warning"?"warning":"error",_=a.get(c.line);_?.message.split(`
`).includes(String(c.message))||(_?(_.message.length<600&&(_.message+=`
`+c.message),y==="error"&&(_.severity=y)):a.set(c.line,{from:t.doc.line(c.line).from,severity:y,message:String(c.message),column:c.column}))}let s=[...a.values()].sort((c,y)=>c.from-y.from);return{effect:Sr.of(s),first:s.find(c=>c.severity==="error")||s[0]}}var ve=()=>import("./cm-cpp-DI5EPGDC.js"),Nr={c:ve,cpp:ve,cc:ve,cxx:ve,h:ve,hpp:ve,py:()=>import("./cm-python-6YRESNJW.js"),java:()=>import("./cm-java-YYRMMB4A.js"),rs:()=>import("./cm-rust-PBPXJH3L.js"),go:()=>import("./cm-go-L74C42P3.js"),js:()=>import("./cm-javascript-ILJN2NOF.js")},Ir={c:sr,cs:ur,kt:dr,ts:hr},fe=(t,n,a)=>({tag:t,color:"var(--syn-"+n+")",...a}),pn=Pt.define([fe([w.keyword,w.modifier,w.controlKeyword,w.definitionKeyword,w.moduleKeyword,w.operatorKeyword,w.self],"kw"),fe([w.typeName,w.className,w.namespace,w.standard(w.typeName)],"type"),fe([w.function(w.variableName),w.function(w.propertyName),w.function(w.definition(w.variableName)),w.macroName,w.standard(w.variableName)],"fn"),fe([w.string,w.character,w.special(w.string),w.regexp,w.escape],"str"),fe([w.number,w.bool,w.null,w.atom],"num"),fe([w.meta,w.processingInstruction,w.annotation],"meta"),fe(w.comment,"com",{fontStyle:"italic"}),fe([w.operator,w.definitionOperator,w.compareOperator,w.arithmeticOperator,w.logicOperator,w.updateOperator],"op"),{tag:[w.punctuation,w.separator,w.bracket],color:"var(--quiet)"},{tag:[w.variableName,w.propertyName],color:"var(--ink)"}]);function Er({wrap:t,relative:n,brackets:a=!0,indent:s="4"}){let c=s==="tab";return[Ct(n?{formatNumber:(y,_)=>{if(y>_.doc.lines)return String(y);let A=_.doc.lineAt(_.selection.main.head).number;return String(y===A?y:Math.abs(y-A))}}:{}),t?te.lineWrapping:[],a?Yt():[],Ot.of(c?"	":" ".repeat(Number(s))),tt.tabSize.of(c?4:Number(s))]}function Qn(t,{source:n,path:a,onChange:s,onSave:c,onPosition:y,onRun:_,onReview:A,onQuit:O,onMode:j,look:q={},line:$=1}){let E=new Te,R=new Te,X=new Te,U=new Te,F=a.split(".").pop(),W=()=>Ir[F]?Kt.define(Ir[F]):[],p=n.replace(/\r\n?/g,`
`),D=tt.create({doc:p,extensions:[R.of([]),X.of([]),E.of(Er(q)),xr,At(),Lt(),Vt(),zt(),Wt(),Ft(),Rt(),U.of(Nr[F]?[]:W()),jt(pn),_r,Et.of([{key:"Escape",run:we},...er,...Ut,...$t,...Xt,qt,{key:"Mod-h",mac:"Mod-Alt-f",run:u=>(ut(u),!0)}]),te.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),te.updateListener.of(u=>{if(u.docChanged&&s(u.state.doc),u.docChanged||u.selectionSet){T(u.state);let b=u.view.scrollDOM,{head:d}=u.state.selection.main;b.scrollLeft&&(d-u.state.doc.lineAt(d).from+8)*u.view.defaultCharacterWidth<b.clientWidth-60&&requestAnimationFrame(()=>b.scrollLeft=0)}})]});function T(u){if(!y)return;let b=u.selection.main.head,d=u.doc.lineAt(b);y(d.number,b-d.from+1)}let v=new te({parent:t,state:D}),K=!1;Nr[F]?.().then(({grammar:u})=>{K||v.dispatch({effects:U.reconfigure(u())})},()=>{K||v.dispatch({effects:U.reconfigure(W())})});let l=$>1&&$<=D.doc.lines?D.doc.line($).to:yr(p,F==="py");l>=0&&v.dispatch({selection:{anchor:l},effects:te.scrollIntoView(l,{y:"center"})}),T(v.state);let k=0,i=0,h;return{doc:()=>v.state.doc,focus:()=>v.focus(),look(u){v.dispatch({effects:E.reconfigure(Er(u))}),v.requestMeasure()},undo(){Bt(v)},type(u){v.dispatch(v.state.replaceSelection(u),{userEvent:"input.type",scrollIntoView:!0})},find(){Ht(v.state)?(we(v),v.focus()):ut(v,!1)},diagnostics(u){let{effect:b,first:d}=Tr(v.state,u||[]);v.dispatch({effects:d?[b,te.scrollIntoView(d.from,{y:"center"})]:b})},goto(u,b=1){if(!(u>=1)||u>v.state.doc.lines)return;let d=v.state.doc.line(u),z=Math.min(d.to,d.from+Math.max(0,b-1));v.dispatch({selection:{anchor:z},effects:te.scrollIntoView(z,{y:"center"})}),v.focus()},async vim(u){let b=++k,d=u&&await import("./cm-vim-TMC7JT3V.js");b===k&&(v.dispatch({effects:R.reconfigure(d?d.bindings(v,{save:c,run:_,submit:A,quit:O}):[])}),d&&d.watch(v,j||(()=>{})))},async intelligence(u){let b=++i;if(h?.disconnect(),h=void 0,v.dispatch({effects:X.reconfigure([])}),!["manual","auto"].includes(u.mode))return;let{connect:d}=await import("./cm-intelligence-74ZJLC2X.js");b===i&&(h=d(v,u),v.dispatch({effects:X.reconfigure(h.extensions)}))},command(u){return h?.command(u)},destroy(){K=!0,++k,++i,h?.disconnect(),v.destroy()}}}export{Qn as createView};
/*!
@codemirror/autocomplete 6.20.4

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/commands 6.11.2

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/lang-cpp 6.0.3

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/lang-go 6.0.1

MIT License

Copyright (C) 2024 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/lang-java 6.0.2

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/lang-javascript 6.2.5

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/lang-python 6.2.1

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/lang-rust 6.0.2

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/language 6.13.1

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/legacy-modes 6.5.5

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/search 6.7.3

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/state 6.7.6

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/streamparser 6.0.0

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@codemirror/view 6.44.3

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/common 1.5.7

MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/cpp 1.1.6

MIT License

Copyright (C) 2020 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/go 1.0.3

MIT License

Copyright (C) 2020 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/highlight 1.2.5

MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/java 1.2.4

MIT License

Copyright (C) 2020 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/javascript 1.5.8

MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/lr 1.4.13

MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/python 1.1.22

MIT License

Copyright (C) 2020 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@lezer/rust 1.0.3

MIT License

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@marijn/find-cluster-break 1.0.4

MIT License

Copyright (C) 2024 by Marijn Haverbeke <marijn@haverbeke.berlin>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@replit/codemirror-vim 6.4.0

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijnh@gmail.com> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

@replit/codemirror-vim-core 0.1.0

MIT License

Copyright (C) 2018-2021 by Marijn Haverbeke <marijnh@gmail.com> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

crelt 1.0.7

Copyright (C) 2020 by Marijn Haverbeke <marijn@haverbeke.berlin>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

esbuild 0.28.2

MIT License

Copyright (c) 2020 Evan Wallace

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

------

style-mod 4.1.5

Copyright (C) 2018 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

------

w3c-keyname 2.2.8

Copyright (C) 2016 by Marijn Haverbeke <marijn@haverbeke.berlin> and others

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
