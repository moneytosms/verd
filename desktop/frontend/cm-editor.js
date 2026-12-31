import{e as lr,f as sr}from"./cm-chunk-SGR2ANLZ.js";import{A as st,B as ct,C as ir,D as or,E as Se,F as ar,b as Qt,c as ot,d as Jt,h as Zt,q as Xt,r as Yt,t as er,u as tr,v as rr,w as at,x as Ue,y as nr,z as lt}from"./cm-chunk-WCNTZADA.js";import{Aa as Gt,D as W,E as Ot,G as Ct,I as Rt,Q as Pt,R as jt,S as Ft,T as Kt,aa as _,ia as Vt,ja as Bt,k as Dt,ka as $t,l as it,m as Ee,o as Lt,r as Me,sa as Ut,u as zt,wa as qt,xa as Wt,y as At,ya as Ht,z as $e}from"./cm-chunk-AEF44JBX.js";function dt(t,n,o,c,l,d){this.indented=t,this.column=n,this.type=o,this.info=c,this.align=l,this.prev=d}function qe(t,n,o,c){var l=t.indented;return t.context&&t.context.type=="statement"&&o!="statement"&&(l=t.context.indented),t.context=new dt(l,n,o,c,null,t.context)}function De(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function cr(t,n,o){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,o))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function ut(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function Y(t){var n=t.statementIndentUnit,o=t.dontAlignCalls,c=t.keywords||{},l=t.types||{},d=t.builtin||{},v=t.blockKeywords||{},I=t.defKeywords||{},A=t.atoms||{},L=t.hooks||{},P=t.multiLineStrings,$=t.indentStatements!==!1,D=t.indentSwitch!==!1,R=t.namespaceSeparator,ne=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,Z=t.numberStart||/[\d\.]/,H=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,J=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,p=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,j=t.isReservedIdentifier||!1,E,K;function U(b,x){var u=b.next();if(L[u]){var k=L[u](b,x);if(k!==!1)return k}if(u=='"'||u=="'")return x.tokenize=s(u),x.tokenize(b,x);if(Z.test(u)){if(b.backUp(1),b.match(H))return"number";b.next()}if(ne.test(u))return E=u,null;if(u=="/"){if(b.eat("*"))return x.tokenize=y,y(b,x);if(b.eat("/"))return b.skipToEnd(),"comment"}if(J.test(u)){for(;!b.match(/^\/[\/*]/,!1)&&b.eat(J););return"operator"}if(b.eatWhile(p),R)for(;b.match(R);)b.eatWhile(p);var z=b.current();return se(c,z)?(se(v,z)&&(E="newstatement"),se(I,z)&&(K=!0),"keyword"):se(l,z)?"type":se(d,z)||j&&j(z)?(se(v,z)&&(E="newstatement"),"builtin"):se(A,z)?"atom":"variable"}function s(b){return function(x,u){for(var k=!1,z,G=!1;(z=x.next())!=null;){if(z==b&&!k){G=!0;break}k=!k&&z=="\\"}return(G||!(k||P))&&(u.tokenize=null),"string"}}function y(b,x){for(var u=!1,k;k=b.next();){if(k=="/"&&u){x.tokenize=null;break}u=k=="*"}return"comment"}function i(b,x){t.typeFirstDefinitions&&b.eol()&&ut(x.context)&&(x.typeAtEndOfLine=cr(b,x,b.pos))}return{name:t.name,startState:function(b){return{tokenize:null,context:new dt(-b,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(b,x){var u=x.context;if(b.sol()&&(u.align==null&&(u.align=!1),x.indented=b.indentation(),x.startOfLine=!0),b.eatSpace())return i(b,x),null;E=K=null;var k=(x.tokenize||U)(b,x);if(k=="comment"||k=="meta")return k;if(u.align==null&&(u.align=!0),E==";"||E==":"||E==","&&b.match(/^\s*(?:\/\/.*)?$/,!1))for(;x.context.type=="statement";)De(x);else if(E=="{")qe(x,b.column(),"}");else if(E=="[")qe(x,b.column(),"]");else if(E=="(")qe(x,b.column(),")");else if(E=="}"){for(;u.type=="statement";)u=De(x);for(u.type=="}"&&(u=De(x));u.type=="statement";)u=De(x)}else E==u.type?De(x):$&&((u.type=="}"||u.type=="top")&&E!=";"||u.type=="statement"&&E=="newstatement")&&qe(x,b.column(),"statement",b.current());if(k=="variable"&&(x.prevToken=="def"||t.typeFirstDefinitions&&cr(b,x,b.start)&&ut(x.context)&&b.match(/^\s*\(/,!1))&&(k="def"),L.token){var z=L.token(b,x,k);z!==void 0&&(k=z)}return k=="def"&&t.styleDefs===!1&&(k="variable"),x.startOfLine=!1,x.prevToken=K?"def":k||E,i(b,x),k},indent:function(b,x,u){if(b.tokenize!=U&&b.tokenize!=null||b.typeAtEndOfLine&&ut(b.context))return null;var k=b.context,z=x&&x.charAt(0),G=z==k.type;if(k.type=="statement"&&z=="}"&&(k=k.prev),t.dontIndentStatements)for(;k.type=="statement"&&t.dontIndentStatements.test(k.info);)k=k.prev;if(L.indent){var oe=L.indent(b,k,x,u.unit);if(typeof oe=="number")return oe}var ee=k.prev&&k.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(z)){for(;k.type!="top"&&k.type!="}";)k=k.prev;return k.indented}return k.type=="statement"?k.indented+(z=="{"?0:n||u.unit):k.align&&(!o||k.type!=")")?k.column+(G?0:1):k.type==")"&&!G?k.indented+(n||u.unit):k.indented+(G?0:u.unit)+(!G&&ee&&!/^(?:case|default)\b/.test(x)?u.unit:0)},languageData:{indentOnInput:D?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(c).concat(Object.keys(l)).concat(Object.keys(d)).concat(Object.keys(A)),...t.languageData}}}function g(t){for(var n={},o=t.split(" "),c=0;c<o.length;++c)n[o[c]]=!0;return n}function se(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var ze="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",dr="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",pr="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",mr="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",dn=g("int long char short double float unsigned signed void bool"),pn=g("SEL instancetype id Class Protocol BOOL");function Ae(t){return se(dn,t)||/.+_t$/.test(t)}function hr(t){return Ae(t)||se(pn,t)}var Oe="case do else for if switch while struct enum union",He="struct enum union";function pe(t,n){if(!n.startOfLine)return!1;for(var o,c=null;o=t.peek();){if(o=="\\"&&t.match(/^.$/)){c=pe;break}else if(o=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=c,"meta"}function Ge(t,n){return n.prevToken=="type"?"type":!1}function Qe(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function B(t){return t.eatWhile(/[\w\.']/),"number"}function de(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var o=t.match(/^"([^\s\\()]{0,16})\(/);return o?(n.cpp11RawStringDelim=o[1],n.tokenize=fr,fr(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function gr(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function ur(t,n){for(var o;(o=t.next())!=null;)if(o=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function fr(t,n){var o=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),c=t.match(new RegExp(".*?\\)"+o+'"'));return c?n.tokenize=null:t.skipToEnd(),"string"}var yr=Y({name:"c",keywords:g(ze),types:Ae,blockKeywords:g(Oe),defKeywords:g(He),typeFirstDefinitions:!0,atoms:g("NULL true false"),isReservedIdentifier:Qe,hooks:{"#":pe,"*":Ge}}),Mn=Y({name:"cpp",keywords:g(ze+" "+dr),types:Ae,blockKeywords:g(Oe+" class try catch"),defKeywords:g(He+" class namespace"),typeFirstDefinitions:!0,atoms:g("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:Qe,hooks:{"#":pe,"*":Ge,u:de,U:de,L:de,R:de,0:B,1:B,2:B,3:B,4:B,5:B,6:B,7:B,8:B,9:B,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&gr(t.current()))return"def"}},namespaceSeparator:"::"}),Dn=Y({name:"java",keywords:g("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:g("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:g("catch class do else finally for if switch try while"),defKeywords:g("class interface enum @interface"),typeFirstDefinitions:!0,atoms:g("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=br,n.tokenize(t,n)):!1}}}),kr=Y({name:"csharp",keywords:g("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:g("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:g("catch class do else finally for foreach if struct switch try while"),defKeywords:g("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:g("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=ur,ur(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function br(t,n){for(var o=!1;!t.eol();){if(!o&&t.match('"""')){n.tokenize=null;break}o=t.next()=="\\"&&!o}return"string"}function Le(t){return function(n,o){for(var c;c=n.next();)if(c=="*"&&n.eat("/"))if(t==1){o.tokenize=null;break}else return o.tokenize=Le(t-1),o.tokenize(n,o);else if(c=="/"&&n.eat("*"))return o.tokenize=Le(t+1),o.tokenize(n,o);return"comment"}}var Ln=Y({name:"scala",keywords:g("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:g("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:g("catch class enum do else finally for forSome if match switch try while"),defKeywords:g("class enum def object package trait type val var"),atoms:g("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=br,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var o=n.context;return o.type=="}"&&o.align&&t.eat(">")?(n.context=new dt(o.indented,o.column,o.type,o.info,null,o.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Le(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function mn(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!t&&!c&&n.match('"')){d=!0;break}if(t&&n.match('"""')){d=!0;break}l=n.next(),!c&&l=="$"&&n.match("{")&&n.skipTo("}"),c=!c&&l=="\\"&&!t}return(d||!t)&&(o.tokenize=null),"string"}}var wr=Y({name:"kotlin",keywords:g("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:g("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:g("catch class do else finally for if where try while enum"),defKeywords:g("class val var object interface fun"),atoms:g("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=mn(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=Le(1),n.tokenize(t,n)):!1},indent:function(t,n,o,c){var l=o&&o.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&o=="")return t.indented;if(t.prevToken=="operator"&&o!="}"&&t.context.type!="}"||t.prevToken=="variable"&&l=="."||(t.prevToken=="}"||t.prevToken==")")&&l==".")return c*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(o||"").charAt(0)?0:c)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),zn=Y({name:"shader",keywords:g("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:g("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:g("for while do if else struct"),builtin:g("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:g("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":pe}}),An=Y({name:"nesc",keywords:g(ze+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:Ae,blockKeywords:g(Oe),atoms:g("null true false"),hooks:{"#":pe}}),On=Y({name:"objectivec",keywords:g(ze+" "+pr),types:hr,builtin:g(mr),blockKeywords:g(Oe+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:g(He+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:g("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Qe,hooks:{"#":pe,"*":Ge}}),Cn=Y({name:"objectivecpp",keywords:g(ze+" "+pr+" "+dr),types:hr,builtin:g(mr),blockKeywords:g(Oe+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:g(He+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:g("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Qe,hooks:{"#":pe,"*":Ge,u:de,U:de,L:de,R:de,0:B,1:B,2:B,3:B,4:B,5:B,6:B,7:B,8:B,9:B,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&gr(t.current()))return"def"}},namespaceSeparator:"::"}),Rn=Y({name:"squirrel",keywords:g("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:Ae,blockKeywords:g("case catch class else for foreach if switch try while"),defKeywords:g("function local class"),typeFirstDefinitions:!0,atoms:g("true false null"),hooks:{"#":pe}}),We=null;function xr(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!c&&n.match('"')&&(t=="single"||n.match('""'))){d=!0;break}if(!c&&n.match("``")){We=xr(t),d=!0;break}l=n.next(),c=t=="single"&&!c&&l=="\\"}return d&&(o.tokenize=null),"string"}}var Pn=Y({name:"ceylon",keywords:g("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:g("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:g("class dynamic function interface module object package value"),builtin:g("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:g("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=xr(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!We||!t.match("`")?!1:(n.tokenize=We,We=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,o){if((o=="variable"||o=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function hn(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function vr(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function gn(t){return t.interpolationStack?t.interpolationStack.length:0}function ft(t,n,o,c){var l=!1;if(n.eat(t))if(n.eat(t))l=!0;else return"string";function d(v,I){for(var A=!1;!v.eol();){if(!c&&!A&&v.peek()=="$")return hn(I),I.tokenize=yn,"string";var L=v.next();if(L==t&&!A&&(!l||v.match(t+t))){I.tokenize=null;break}A=!c&&!A&&L=="\\"}return"string"}return o.tokenize=d,d(n,o)}function yn(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=kn,null}function kn(t,n){return t.eatWhile(/[\w_]/),n.tokenize=vr(n),"variable"}var jn=Y({name:"dart",keywords:g("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:g("try catch finally do else for if switch while"),builtin:g("void bool num int double dynamic var String Null Never"),atoms:g("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return ft("'",t,n,!1)},'"':function(t,n){return ft('"',t,n,!1)},r:function(t,n){var o=t.peek();return o=="'"||o=='"'?ft(t.next(),t,n,!0):!1},"}":function(t,n){return gn(n)>0?(n.tokenize=vr(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Le(1),n.tokenize(t,n)):!1},token:function(t,n,o){if(o=="variable"){var c=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(c.test(t.current()))return"type"}}}});function Je(t){var n=t.statementIndent,o=t.jsonld,c=t.json||o,l=t.typescript,d=t.wordCharacters||/[\w$\xa1-\uffff]/,v=(function(){function e(X){return{type:X,style:"keyword"}}var r=e("keyword a"),a=e("keyword b"),f=e("keyword c"),m=e("keyword d"),M=e("operator"),C={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:a,do:a,try:a,finally:a,return:m,break:m,continue:m,new:e("new"),delete:f,void:f,throw:f,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:M,typeof:M,instanceof:M,true:C,false:C,null:C,undefined:C,NaN:C,Infinity:C,this:e("this"),class:e("class"),super:e("atom"),yield:f,export:e("export"),import:e("import"),extends:f,await:f}})(),I=/[+\-*&%=<>!?|~^@]/,A=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function L(e){for(var r=!1,a,f=!1;(a=e.next())!=null;){if(!r){if(a=="/"&&!f)return;a=="["?f=!0:f&&a=="]"&&(f=!1)}r=!r&&a=="\\"}}var P,$;function D(e,r,a){return P=e,$=a,r}function R(e,r){var a=e.next();if(a=='"'||a=="'")return r.tokenize=ne(a),r.tokenize(e,r);if(a=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return D("number","number");if(a=="."&&e.match(".."))return D("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(a))return D(a);if(a=="="&&e.eat(">"))return D("=>","operator");if(a=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return D("number","number");if(/\d/.test(a))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),D("number","number");if(a=="/")return e.eat("*")?(r.tokenize=Z,Z(e,r)):e.eat("/")?(e.skipToEnd(),D("comment","comment")):fn(e,r,1)?(L(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),D("regexp","string.special")):(e.eat("="),D("operator","operator",e.current()));if(a=="`")return r.tokenize=H,H(e,r);if(a=="#"&&e.peek()=="!")return e.skipToEnd(),D("meta","meta");if(a=="#"&&e.eatWhile(d))return D("variable","property");if(a=="<"&&e.match("!--")||a=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),D("comment","comment");if(I.test(a))return(a!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(a=="!"||a=="=")&&e.eat("="):/[<>*+\-|&?]/.test(a)&&(e.eat(a),a==">"&&e.eat(a))),a=="?"&&e.eat(".")?D("."):D("operator","operator",e.current());if(d.test(a)){e.eatWhile(d);var f=e.current();if(r.lastType!="."){if(v.propertyIsEnumerable(f)){var m=v[f];return D(m.type,m.style,f)}if(f=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return D("async","keyword",f)}return D("variable","variable",f)}}function ne(e){return function(r,a){var f=!1,m;if(o&&r.peek()=="@"&&r.match(A))return a.tokenize=R,D("jsonld-keyword","meta");for(;(m=r.next())!=null&&!(m==e&&!f);)f=!f&&m=="\\";return f||(a.tokenize=R),D("string","string")}}function Z(e,r){for(var a=!1,f;f=e.next();){if(f=="/"&&a){r.tokenize=R;break}a=f=="*"}return D("comment","comment")}function H(e,r){for(var a=!1,f;(f=e.next())!=null;){if(!a&&(f=="`"||f=="$"&&e.eat("{"))){r.tokenize=R;break}a=!a&&f=="\\"}return D("quasi","string.special",e.current())}var J="([{}])";function p(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var a=e.string.indexOf("=>",e.start);if(!(a<0)){if(l){var f=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,a));f&&(a=f.index)}for(var m=0,M=!1,C=a-1;C>=0;--C){var X=e.string.charAt(C),te=J.indexOf(X);if(te>=0&&te<3){if(!m){++C;break}if(--m==0){X=="("&&(M=!0);break}}else if(te>=3&&te<6)++m;else if(d.test(X))M=!0;else if(/["'\/`]/.test(X))for(;;--C){if(C==0)return;var Ie=e.string.charAt(C-1);if(Ie==X&&e.string.charAt(C-2)!="\\"){C--;break}}else if(M&&!m){++C;break}}M&&!m&&(r.fatArrowAt=C)}}var j={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function E(e,r,a,f,m,M){this.indented=e,this.column=r,this.type=a,this.prev=m,this.info=M,f!=null&&(this.align=f)}function K(e,r){for(var a=e.localVars;a;a=a.next)if(a.name==r)return!0;for(var f=e.context;f;f=f.prev)for(var a=f.vars;a;a=a.next)if(a.name==r)return!0}function U(e,r,a,f,m){var M=e.cc;for(s.state=e,s.stream=m,s.marked=null,s.cc=M,s.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var C=M.length?M.pop():c?T:h;if(C(a,f)){for(;M.length&&M[M.length-1].lex;)M.pop()();return s.marked?s.marked:a=="variable"&&K(e,f)?"variableName.local":r}}}var s={state:null,column:null,marked:null,cc:null};function y(){for(var e=arguments.length-1;e>=0;e--)s.cc.push(arguments[e])}function i(){return y.apply(null,arguments),!0}function b(e,r){for(var a=r;a;a=a.next)if(a.name==e)return!0;return!1}function x(e){var r=s.state;if(s.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var a=u(e,r.context);if(a!=null){r.context=a;return}}else if(!b(e,r.localVars)){r.localVars=new G(e,r.localVars);return}}t.globalVars&&!b(e,r.globalVars)&&(r.globalVars=new G(e,r.globalVars))}function u(e,r){if(r)if(r.block){var a=u(e,r.prev);return a?a==r.prev?r:new z(a,r.vars,!0):null}else return b(e,r.vars)?r:new z(r.prev,new G(e,r.vars),!1);else return null}function k(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function z(e,r,a){this.prev=e,this.vars=r,this.block=a}function G(e,r){this.name=e,this.next=r}var oe=new G("this",new G("arguments",null));function ee(){s.state.context=new z(s.state.context,s.state.localVars,!1),s.state.localVars=oe}function ce(){s.state.context=new z(s.state.context,s.state.localVars,!0),s.state.localVars=null}ee.lex=ce.lex=!0;function Q(){s.state.localVars=s.state.context.vars,s.state.context=s.state.context.prev}Q.lex=!0;function S(e,r){var a=function(){var f=s.state,m=f.indented;if(f.lexical.type=="stat")m=f.lexical.indented;else for(var M=f.lexical;M&&M.type==")"&&M.align;M=M.prev)m=M.indented;f.lexical=new E(m,s.stream.column(),e,null,f.lexical,r)};return a.lex=!0,a}function w(){var e=s.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}w.lex=!0;function N(e){function r(a){return a==e?i():e==";"||a=="}"||a==")"||a=="]"?y():i(r)}return r}function h(e,r){return e=="var"?i(S("vardef",r),rt,N(";"),w):e=="keyword a"?i(S("form"),Xe,h,w):e=="keyword b"?i(S("form"),h,w):e=="keyword d"?s.stream.match(/^\s*$/,!1)?i():i(S("stat"),ke,N(";"),w):e=="debugger"?i(N(";")):e=="{"?i(S("}"),ce,je,w,Q):e==";"?i():e=="if"?(s.state.lexical.info=="else"&&s.state.cc[s.state.cc.length-1]==w&&s.state.cc.pop()(),i(S("form"),Xe,h,w,St)):e=="function"?i(fe):e=="for"?i(S("form"),ce,_t,h,Q,w):e=="class"||l&&r=="interface"?(s.marked="keyword",i(S("form",e=="class"?e:r),Nt,w)):e=="variable"?l&&r=="declare"?(s.marked="keyword",i(h)):l&&(r=="module"||r=="enum"||r=="type")&&s.stream.match(/^\s*\w/,!1)?(s.marked="keyword",r=="enum"?i(Mt):r=="type"?i(Tt,N("operator"),O,N(";")):i(S("form"),re,N("{"),S("}"),je,w,w)):l&&r=="namespace"?(s.marked="keyword",i(S("form"),T,h,w)):l&&r=="abstract"?(s.marked="keyword",i(h)):i(S("stat"),qr):e=="switch"?i(S("form"),Xe,N("{"),S("}","switch"),ce,je,w,w,Q):e=="case"?i(T,N(":")):e=="default"?i(N(":")):e=="catch"?i(S("form"),ee,F,h,w,Q):e=="export"?i(S("stat"),on,w):e=="import"?i(S("stat"),an,w):e=="async"?i(h):r=="@"?i(T,h):y(S("stat"),T,N(";"),w)}function F(e){if(e=="(")return i(ye,N(")"))}function T(e,r){return kt(e,r,!1)}function V(e,r){return kt(e,r,!0)}function Xe(e){return e!="("?y():i(S(")"),ke,N(")"),w)}function kt(e,r,a){if(s.state.fatArrowAt==s.stream.start){var f=a?wt:bt;if(e=="(")return i(ee,S(")"),q(ye,")"),w,N("=>"),f,Q);if(e=="variable")return y(ee,re,N("=>"),f,Q)}var m=a?be:he;return j.hasOwnProperty(e)?i(m):e=="function"?i(fe,m):e=="class"||l&&r=="interface"?(s.marked="keyword",i(S("form"),nn,w)):e=="keyword c"||e=="async"?i(a?V:T):e=="("?i(S(")"),ke,N(")"),w,m):e=="operator"||e=="spread"?i(a?V:T):e=="["?i(S("]"),sn,w,m):e=="{"?Te(Pe,"}",null,m):e=="quasi"?y(Re,m):e=="new"?i(Br(a)):i()}function ke(e){return e.match(/[;\}\)\],]/)?y():y(T)}function he(e,r){return e==","?i(ke):be(e,r,!1)}function be(e,r,a){var f=a==!1?he:be,m=a==!1?T:V;if(e=="=>")return i(ee,a?wt:bt,Q);if(e=="operator")return/\+\+|--/.test(r)||l&&r=="!"?i(f):l&&r=="<"&&s.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(S(">"),q(O,">"),w,f):r=="?"?i(T,N(":"),m):i(m);if(e=="quasi")return y(Re,f);if(e!=";"){if(e=="(")return Te(V,")","call",f);if(e==".")return i(Wr,f);if(e=="[")return i(S("]"),ke,N("]"),w,f);if(l&&r=="as")return s.marked="keyword",i(O,f);if(e=="regexp")return s.state.lastType=s.marked="operator",s.stream.backUp(s.stream.pos-s.stream.start-1),i(m)}}function Re(e,r){return e!="quasi"?y():r.slice(r.length-2)!="${"?i(Re):i(ke,Vr)}function Vr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=H,i(Re)}function bt(e){return p(s.stream,s.state),y(e=="{"?h:T)}function wt(e){return p(s.stream,s.state),y(e=="{"?h:V)}function Br(e){return function(r){return r=="."?i(e?Ur:$r):r=="variable"&&l?i(Xr,e?be:he):y(e?V:T)}}function $r(e,r){if(r=="target")return s.marked="keyword",i(he)}function Ur(e,r){if(r=="target")return s.marked="keyword",i(be)}function qr(e){return e==":"?i(w,h):y(he,N(";"),w)}function Wr(e){if(e=="variable")return s.marked="property",i()}function Pe(e,r){if(e=="async")return s.marked="property",i(Pe);if(e=="variable"||s.style=="keyword"){if(s.marked="property",r=="get"||r=="set")return i(Hr);var a;return l&&s.state.fatArrowAt==s.stream.start&&(a=s.stream.match(/^\s*:\s*/,!1))&&(s.state.fatArrowAt=s.stream.pos+a[0].length),i(ge)}else{if(e=="number"||e=="string")return s.marked=o?"property":s.style+" property",i(ge);if(e=="jsonld-keyword")return i(ge);if(l&&k(r))return s.marked="keyword",i(Pe);if(e=="[")return i(T,we,N("]"),ge);if(e=="spread")return i(V,ge);if(r=="*")return s.marked="keyword",i(Pe);if(e==":")return y(ge)}}function Hr(e){return e!="variable"?y(ge):(s.marked="property",i(fe))}function ge(e){if(e==":")return i(V);if(e=="(")return y(fe)}function q(e,r,a){function f(m,M){if(a?a.indexOf(m)>-1:m==","){var C=s.state.lexical;return C.info=="call"&&(C.pos=(C.pos||0)+1),i(function(X,te){return X==r||te==r?y():y(e)},f)}return m==r||M==r?i():a&&a.indexOf(";")>-1?y(e):i(N(r))}return function(m,M){return m==r||M==r?i():y(e,f)}}function Te(e,r,a){for(var f=3;f<arguments.length;f++)s.cc.push(arguments[f]);return i(S(r,a),q(e,r),w)}function je(e){return e=="}"?i():y(h,je)}function we(e,r){if(l){if(e==":")return i(O);if(r=="?")return i(we)}}function Gr(e,r){if(l&&(e==":"||r=="in"))return i(O)}function xt(e){if(l&&e==":")return s.stream.match(/^\s*\w+\s+is\b/,!1)?i(T,Qr,O):i(O)}function Qr(e,r){if(r=="is")return s.marked="keyword",i()}function O(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return s.marked="keyword",i(r=="typeof"?V:O);if(e=="variable"||r=="void")return s.marked="type",i(ae);if(r=="|"||r=="&")return i(O);if(e=="string"||e=="number"||e=="atom")return i(ae);if(e=="[")return i(S("]"),q(O,"]",","),w,ae);if(e=="{")return i(S("}"),Ye,w,ae);if(e=="(")return i(q(tt,")"),Jr,ae);if(e=="<")return i(q(O,">"),O);if(e=="quasi")return y(et,ae)}function Jr(e){if(e=="=>")return i(O)}function Ye(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Ye):y(Ne,Ye)}function Ne(e,r){if(e=="variable"||s.style=="keyword")return s.marked="property",i(Ne);if(r=="?"||e=="number"||e=="string")return i(Ne);if(e==":")return i(O);if(e=="[")return i(N("variable"),Gr,N("]"),Ne);if(e=="(")return y(ve,Ne);if(!e.match(/[;\}\)\],]/))return i()}function et(e,r){return e!="quasi"?y():r.slice(r.length-2)!="${"?i(et):i(O,Zr)}function Zr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=H,i(et)}function tt(e,r){return e=="variable"&&s.stream.match(/^\s*[?:]/,!1)||r=="?"?i(tt):e==":"?i(O):e=="spread"?i(tt):y(O)}function ae(e,r){if(r=="<")return i(S(">"),q(O,">"),w,ae);if(r=="|"||e=="."||r=="&")return i(O);if(e=="[")return i(O,N("]"),ae);if(r=="extends"||r=="implements")return s.marked="keyword",i(O);if(r=="?")return i(O,N(":"),O)}function Xr(e,r){if(r=="<")return i(S(">"),q(O,">"),w,ae)}function Fe(){return y(O,Yr)}function Yr(e,r){if(r=="=")return i(O)}function rt(e,r){return r=="enum"?(s.marked="keyword",i(Mt)):y(re,we,ue,tn)}function re(e,r){if(l&&k(r))return s.marked="keyword",i(re);if(e=="variable")return x(r),i();if(e=="spread")return i(re);if(e=="[")return Te(en,"]");if(e=="{")return Te(vt,"}")}function vt(e,r){return e=="variable"&&!s.stream.match(/^\s*:/,!1)?(x(r),i(ue)):(e=="variable"&&(s.marked="property"),e=="spread"?i(re):e=="}"?y():e=="["?i(T,N("]"),N(":"),vt):i(N(":"),re,ue))}function en(){return y(re,ue)}function ue(e,r){if(r=="=")return i(V)}function tn(e){if(e==",")return i(rt)}function St(e,r){if(e=="keyword b"&&r=="else")return i(S("form","else"),h,w)}function _t(e,r){if(r=="await")return i(_t);if(e=="(")return i(S(")"),rn,w)}function rn(e){return e=="var"?i(rt,xe):e=="variable"?i(xe):y(xe)}function xe(e,r){return e==")"?i():e==";"?i(xe):r=="in"||r=="of"?(s.marked="keyword",i(T,xe)):y(T,xe)}function fe(e,r){if(r=="*")return s.marked="keyword",i(fe);if(e=="variable")return x(r),i(fe);if(e=="(")return i(ee,S(")"),q(ye,")"),w,xt,h,Q);if(l&&r=="<")return i(S(">"),q(Fe,">"),w,fe)}function ve(e,r){if(r=="*")return s.marked="keyword",i(ve);if(e=="variable")return x(r),i(ve);if(e=="(")return i(ee,S(")"),q(ye,")"),w,xt,Q);if(l&&r=="<")return i(S(">"),q(Fe,">"),w,ve)}function Tt(e,r){if(e=="keyword"||e=="variable")return s.marked="type",i(Tt);if(r=="<")return i(S(">"),q(Fe,">"),w)}function ye(e,r){return r=="@"&&i(T,ye),e=="spread"?i(ye):l&&k(r)?(s.marked="keyword",i(ye)):l&&e=="this"?i(we,ue):y(re,we,ue)}function nn(e,r){return e=="variable"?Nt(e,r):Ke(e,r)}function Nt(e,r){if(e=="variable")return x(r),i(Ke)}function Ke(e,r){if(r=="<")return i(S(">"),q(Fe,">"),w,Ke);if(r=="extends"||r=="implements"||l&&e==",")return r=="implements"&&(s.marked="keyword"),i(l?O:T,Ke);if(e=="{")return i(S("}"),le,w)}function le(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||l&&k(r))&&s.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return s.marked="keyword",i(le);if(e=="variable"||s.style=="keyword")return s.marked="property",i(Ve,le);if(e=="number"||e=="string")return i(Ve,le);if(e=="[")return i(T,we,N("]"),Ve,le);if(r=="*")return s.marked="keyword",i(le);if(l&&e=="(")return y(ve,le);if(e==";"||e==",")return i(le);if(e=="}")return i();if(r=="@")return i(T,le)}function Ve(e,r){if(r=="!"||r=="?")return i(Ve);if(e==":")return i(O,ue);if(r=="=")return i(V);var a=s.state.lexical.prev,f=a&&a.info=="interface";return y(f?ve:fe)}function on(e,r){return r=="*"?(s.marked="keyword",i(nt,N(";"))):r=="default"?(s.marked="keyword",i(T,N(";"))):e=="{"?i(q(It,"}"),nt,N(";")):y(h)}function It(e,r){if(r=="as")return s.marked="keyword",i(N("variable"));if(e=="variable")return y(V,It)}function an(e){return e=="string"?i():e=="("?y(T):e=="."?y(he):y(Be,Et,nt)}function Be(e,r){return e=="{"?Te(Be,"}"):(e=="variable"&&x(r),r=="*"&&(s.marked="keyword"),i(ln))}function Et(e){if(e==",")return i(Be,Et)}function ln(e,r){if(r=="as")return s.marked="keyword",i(Be)}function nt(e,r){if(r=="from")return s.marked="keyword",i(T)}function sn(e){return e=="]"?i():y(q(V,"]"))}function Mt(){return y(S("form"),re,N("{"),S("}"),q(cn,"}"),w,w)}function cn(){return y(re,ue)}function un(e,r){return e.lastType=="operator"||e.lastType==","||I.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function fn(e,r,a){return r.tokenize==R&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(a||0)))}return{name:t.name,startState:function(e){var r={tokenize:R,lastType:"sof",cc:[],lexical:new E(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new z(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),p(e,r)),r.tokenize!=Z&&e.eatSpace())return null;var a=r.tokenize(e,r);return P=="comment"?a:(r.lastType=P=="operator"&&($=="++"||$=="--")?"incdec":P,U(r,a,P,$,e))},indent:function(e,r,a){if(e.tokenize==Z||e.tokenize==H)return null;if(e.tokenize!=R)return 0;var f=r&&r.charAt(0),m=e.lexical,M;if(!/^\s*else\b/.test(r))for(var C=e.cc.length-1;C>=0;--C){var X=e.cc[C];if(X==w)m=m.prev;else if(X!=St&&X!=Q)break}for(;(m.type=="stat"||m.type=="form")&&(f=="}"||(M=e.cc[e.cc.length-1])&&(M==he||M==be)&&!/^[,\.=+\-*:?[\(]/.test(r));)m=m.prev;n&&m.type==")"&&m.prev.type=="stat"&&(m=m.prev);var te=m.type,Ie=f==te;return te=="vardef"?m.indented+(e.lastType=="operator"||e.lastType==","?m.info.length+1:0):te=="form"&&f=="{"?m.indented:te=="form"?m.indented+a.unit:te=="stat"?m.indented+(un(e,r)?n||a.unit:0):m.info=="switch"&&!Ie&&t.doubleIndentSwitch!=!1?m.indented+(/^(?:case|default)\b/.test(r)?a.unit:2*a.unit):m.align?m.column+(Ie?0:1):m.indented+(Ie?0:a.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:c?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var Kn=Je({name:"javascript"}),Vn=Je({name:"json",json:!0}),Bn=Je({name:"json",jsonld:!0}),Sr=Je({name:"typescript",typescript:!0});var pt=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g,Ce=new RegExp(pt.source.replace("[{}]","[{}()[\\]]"),"g");function _r(t,n){return n?wn(t):bn(t)}function bn(t){for(let n of["solve","main"]){let o=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!o)continue;let c=o.index+o[0].length;pt.lastIndex=c;let l=1,d=-1,v;for(;l&&(v=pt.exec(t));)v[0]==="{"?l++:v[0]==="}"&&!--l&&(d=v.index);if(!(d<0))return Tr(t,c,d)}return-1}function wn(t){for(let n of["solve","main"]){let o=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!o)continue;let c=o.index+o[0].length,l=c;for(let d of t.slice(c+1).split(`
`)){if(d.trim()&&d.length-d.trimStart().length<=o[1].length)break;l+=d.length+1}return Tr(t,c,Math.min(l,t.length))}return-1}function Tr(t,n,o){let c=n,l=-1,d=-1,v=t.slice(n,o).split(`
`);for(let I=0;I<v.length;I++){let A=v[I],L=c+A.length;(I&&I<v.length-1||I&&A.trim())&&(A.trim()?/^\s*(return\b|pass\s*$)/.test(A)||(l=c+A.trimEnd().length):A&&d<0&&(d=L)),c=L+1}return d>=0?d:l>=0?l:n}var Nr=W.domEventHandlers({beforeinput(t,n){if(t.inputType!=="insertText"||!t.data||t.isComposing||n.composing||!t.cancelable||n.state.readOnly)return!1;t.preventDefault();let{from:o,to:c}=n.state.selection.main,l=()=>n.state.update(n.state.replaceSelection(t.data),{userEvent:"input.type",scrollIntoView:!0});return n.state.facet(W.inputHandler).some(d=>d(n,o,c,t.data,l))||n.dispatch(l()),!0}});function xn(t,n){let o=[];Ce.lastIndex=0;for(let l;(l=Ce.exec(t))&&l.index<n;)l[0]==="{"||l[0]==="("||l[0]==="["?o.push(l):(l[0]==="}"||l[0]===")"||l[0]==="]")&&o.pop();let c=o.at(-1);return{at:c?c.index:-1,loose:!!(c&&c[0]!=="{")}}function vn(t){let n=0;Ce.lastIndex=0;for(let o;o=Ce.exec(t);)if(o[0]==="{")n++;else if(o[0]==="}"&&--n<0)return!1;return!n}var Ir=it.high(W.inputHandler.of((t,n,o,c)=>{if(c!=="}"||n!==o||t.state.selection.ranges.length>1)return!1;let{doc:l}=t.state,d=l.lineAt(n);if(d.text.trim()||d.number===l.lines)return!1;let v=l.line(d.number+1),I=v.text.search(/\S/);return v.text[I]!=="}"||!vn(l.toString())?!1:(t.dispatch({changes:{from:d.from,to:v.from},selection:{anchor:d.from+I+1},scrollIntoView:!0,userEvent:"input.type"}),!0)})),Sn=/^\s*(case\b|default\s*:|public\s*:|private\s*:|protected\s*:)/,Er=Vt.of((t,n)=>{let{doc:o}=t.state,c=o.lineAt(n),l=/^\s*\}/.test(t.textAfterPos(n));if(!l){let L=t.lineAt(n,-1),P=L.from<n?L.text.slice(0,n-L.from):"";for(let $=c.number-1;!P.trim()&&$>0;$--)P=o.line($).text;if(!/[;}]\s*(\/\/.*)?$/.test(P))return}let d=o.toString(),{at:v,loose:I}=xn(d,n);if(v<0||I)return;let A=o.lineAt(v);if(l)return t.lineIndent(A.from);for(let L=A.number+1;L<=o.lines&&o.line(L).from<n;L++){let P=o.line(L);if(P.text.trim())return Sn.test(P.text)||/^\s*[#}]/.test(P.text)?void 0:t.lineIndent(P.from)}}),mt=new WeakMap,Mr=t=>it.high(W.inputHandler.of((n,o,c,l)=>{let d=mt.get(n);if(mt.delete(n),o!==c||l.length!==1||n.state.selection.ranges.length>1)return!1;let v=d?.at===o?d.count:0;if(l===" ")return mt.set(n,{at:o+1,count:v+1}),!1;let I=n.state.doc.lineAt(o),A=o-I.from,L=$t(n.state);if(!v||v===A||v%L||/\S/.test(I.text.slice(0,A))||I.text.slice(0,A).includes("	"))return!1;let P=t?Math.max(v,A-v):v;return n.dispatch({changes:{from:I.from,to:o,insert:" ".repeat(P)+l},selection:{anchor:I.from+P+1},scrollIntoView:!0,userEvent:"input.type"}),!0}));var Dr=/Mac/.test(navigator.platform),Lr=1e3,ht=!1,zr=new WeakMap;function gt(t,n=!0){or(t),zr.get(t)?.(n)}function ie(t,n={},...o){let c=document.createElement(t);for(let[l,d]of Object.entries(n))l in c?c[l]=d:c.setAttribute(l,d);return c.append(...o),c}function _n(t){let n=Ue(t.state),o=(p,j,E)=>ie("input",{type:"text",placeholder:p,"aria-label":p,value:j,spellcheck:!1,autocomplete:"off",...E?{"main-field":"true"}:{}}),c=o("Find",n.search,!0),l=o("Replace with",n.replace),d=ie("output",{className:"cm-find-count","aria-live":"polite"}),v=(p,j,E)=>{let K=ie("button",{type:"button",title:j,"aria-label":j,"aria-pressed":String(E),className:"cm-find-flag"},p);return K.onclick=()=>{K.setAttribute("aria-pressed",String(K.getAttribute("aria-pressed")!=="true")),D()},K},I=v("Aa","Match case",n.caseSensitive),A=v("ab","Whole word",n.wholeWord),L=v(".*","Regular expression",n.regexp),P=p=>p.getAttribute("aria-pressed")==="true",$=(p,j,E)=>{let K=ie("button",{type:"button",title:j,"aria-label":j},p);return K.onclick=()=>{E(t),R()},K};function D(){let p=new rr({search:c.value,replace:l.value,caseSensitive:P(I),wholeWord:P(A),regexp:P(L)});p.eq(Ue(t.state))||t.dispatch({effects:at.of(p)}),R()}function R(){let p=Ue(t.state);if(J.classList.remove("cm-find-none"),!p.search)return d.textContent="",0;if(!p.valid)return d.textContent="Bad pattern",J.classList.add("cm-find-none"),0;let{from:j,to:E}=t.state.selection.main,K=p.getCursor(t.state),U=0,s=0;for(let y=K.next();!y.done&&U<Lr;y=K.next())U++,y.value.from===j&&y.value.to===E&&(s=U);return d.textContent=U?(s?s+" of ":"")+U+(U===Lr?"+":"")+(s?"":U===1?" match":" matches"):"No matches",J.classList.toggle("cm-find-none",!U),U}let ne=ie("button",{type:"button",className:"cm-find-more",title:Dr?"Replace (\u2318\u2325F)":"Replace (Ctrl+H)","aria-label":"Show replace"},"\u203A"),Z=ie("div",{className:"cm-find-row cm-find-second"},ie("span",{className:"cm-find-field"},l),$("Replace","Replace this match",ct),$("Replace all","Replace every match",p=>{let j=R();j&&ir(p)&&p.dom.dispatchEvent(new CustomEvent("verd:replaced",{bubbles:!0,detail:{total:j,text:l.value}}))}));function H(p,j){ht=p,Z.hidden=!p,ne.setAttribute("aria-expanded",String(p)),j&&(p?l:c).focus()}ne.onclick=()=>H(Z.hidden,!0);let J=ie("div",{className:"cm-find",role:"search","aria-label":"Find and replace"},ie("div",{className:"cm-find-row"},ne,ie("span",{className:"cm-find-field"},c,I,A,L),d,$("\u2191","Previous match (Shift+Enter)",st),$("\u2193","Next match (Enter)",lt),$("\u2715","Close (Esc)",p=>{Se(p),p.focus()})),Z);return H(ht),zr.set(t,p=>H(!0,p)),c.oninput=l.oninput=D,J.onkeydown=p=>{if(Dr?p.metaKey&&p.altKey&&p.code==="KeyF":p.ctrlKey&&p.key.toLowerCase()==="h")return p.preventDefault(),p.stopPropagation(),H(!0,!0);p.key==="Escape"?(p.preventDefault(),p.stopPropagation(),Se(t),t.focus()):p.key==="Tab"&&!p.shiftKey&&p.target===c&&ht?(p.preventDefault(),l.focus(),l.select()):p.key==="Enter"&&!p.ctrlKey&&!p.metaKey&&p.target.tagName==="INPUT"&&(p.preventDefault(),(p.target===l?ct:p.shiftKey?st:lt)(t),R())},{dom:J,top:!0,mount(){c.select(),R()},update(p){(p.docChanged||p.selectionSet)&&R();for(let j of p.transactions)for(let E of j.effects)E.is(at)&&E.value.search!==c.value&&(c.value=E.value.search,R())}}}var Ar=tr({top:!0,createPanel:_n});var Or=Lt.define(),yt=class extends At{constructor(n,o,c){super(),this.severity=n,this.text=o,this.old=c}eq(n){return n.old===this.old&&n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+(this.old?"old":this.severity),n.setAttribute("role","note"),n.textContent=this.text,n}},Ze=class extends Pt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},Tn={error:new Ze("error"),warning:new Ze("warning")},Nn=Dt.define({create:()=>[],update(t,n){for(let o of n.effects)if(o.is(Or))return o.value;return!n.docChanged||!t.length?t:t.map(o=>{let c=n.startState.doc.lineAt(o.from),l=o.old||!!n.changes.touchesRange(c.from,c.to);return{...o,old:l,from:n.newDoc.lineAt(n.changes.mapPos(o.from,-1)).from}}).filter(o=>!o.old||n.newDoc.lineAt(o.from).length)},provide:t=>[W.decorations.compute([t],n=>{let o=[];for(let c of n.field(t)){let l=n.doc.lineAt(c.from);c.old||o.push($e.line({class:"cm-diag-line cm-diag-"+c.severity}).range(l.from)),o.push($e.widget({widget:new yt(c.severity,c.message,c.old),block:!0,side:1}).range(l.to))}return $e.set(o,!0)}),jt.compute([t],n=>zt.of(n.field(t).filter(o=>!o.old).map(o=>Tn[o.severity].range(o.from)),!0))]}),Cr=Nn;function Rr(t,n){let o=new Map;for(let l of n){if(!(l.line>=1)||l.line>t.doc.lines)continue;let d=l.severity==="warning"?"warning":"error",v=o.get(l.line);v?.message.split(`
`).includes(String(l.message))||(v?(v.message.length<600&&(v.message+=`
`+l.message),d==="error"&&(v.severity=d)):o.set(l.line,{from:t.doc.line(l.line).from,severity:d,message:String(l.message),column:l.column}))}let c=[...o.values()].sort((l,d)=>l.from-d.from);return{effect:Or.of(c),first:c.find(l=>l.severity==="error")||c[0]}}var Pr=new Set(["c","cpp","cc","cxx","h","hpp","java","cs","js","ts","kt","rs","go"]),_e=()=>import("./cm-cpp-B5LF5LBE.js"),jr={c:_e,cpp:_e,cc:_e,cxx:_e,h:_e,hpp:_e,py:()=>import("./cm-python-2LRXFBYA.js"),java:()=>import("./cm-java-WCCP2WQB.js"),rs:()=>import("./cm-rust-35DFBMG6.js"),go:()=>import("./cm-go-EQQZ7DAU.js"),js:()=>import("./cm-javascript-4QZKJVJL.js")},Fr={c:yr,cs:kr,kt:wr,ts:Sr},me=(t,n,o)=>({tag:t,color:"var(--syn-"+n+")",...o}),In=qt.define([me([_.keyword,_.modifier,_.controlKeyword,_.definitionKeyword,_.moduleKeyword,_.operatorKeyword,_.self],"kw"),me([_.typeName,_.className,_.namespace,_.standard(_.typeName)],"type"),me([_.function(_.variableName),_.function(_.propertyName),_.function(_.definition(_.variableName)),_.macroName,_.standard(_.variableName)],"fn"),me([_.string,_.character,_.special(_.string),_.regexp,_.escape],"str"),me([_.number,_.bool,_.null,_.atom],"num"),me([_.meta,_.processingInstruction,_.annotation],"meta"),me(_.comment,"com",{fontStyle:"var(--comment-style,italic)"}),me([_.operator,_.definitionOperator,_.compareOperator,_.arithmeticOperator,_.logicOperator,_.updateOperator],"op"),{tag:[_.punctuation,_.separator,_.bracket],color:"var(--quiet)"},{tag:[_.variableName,_.propertyName],color:"var(--ink)"}]);function Kr({wrap:t,relative:n,brackets:o=!0,indent:c="4"}){let l=c==="tab";return[Ft(n?{formatNumber:(d,v)=>{if(d>v.doc.lines)return String(d);let I=v.doc.lineAt(v.selection.main.head).number;return String(d===I?d:Math.abs(d-I))}}:{}),t?W.lineWrapping:[],o?[lr(),Ir]:[],Bt.of(l?"	":" ".repeat(Number(c))),Me.tabSize.of(l?4:Number(c))]}var En=W.editorAttributes.compute(["selection"],t=>t.selection.ranges.some(n=>!n.empty)?{class:"cm-selecting"}:{});function hi(t,{source:n,path:o,onChange:c,onSave:l,onPosition:d,onRun:v,onReview:I,onQuit:A,onMap:L,onMode:P,look:$={},line:D=1,left:R}){let ne=new Ee,Z=new Ee,H=new Ee,J=new Ee,p=o.split(".").pop(),j=()=>Fr[p]?Gt.define(Fr[p]):[],E=n.replace(/\r\n?/g,`
`),K=[Z.of([]),H.of([]),ne.of(Kr($)),Ar,Kt(),Rt(),Nr,Mr(Pr.has(p)),Pr.has(p)?Er:[],Qt({minDepth:5e3}),Ct(),En,er({minSelectionLength:2}),Ht(),Ut(),J.of(jr[p]?[]:j()),Wt(In),Cr,Ot.of([{key:"Escape",run:Se},...sr,...Xt,...Zt,...ar,Yt,{key:"Mod-h",mac:"Mod-Alt-f",run:h=>(gt(h),!0)}]),W.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),W.updateListener.of(h=>{if(h.docChanged&&c(h.state.doc),h.docChanged||h.selectionSet){x(h.state);let F=h.view.scrollDOM,{head:T}=h.state.selection.main;F.scrollLeft&&(T-h.state.doc.lineAt(T).from+8)*h.view.defaultCharacterWidth<F.clientWidth-60&&requestAnimationFrame(()=>F.scrollLeft=0)}})],U=-1e9;K.push(Me.transactionFilter.of(h=>h.isUserEvent("select")&&!h.docChanged&&performance.now()-U<300?[]:h));let s=R?.state.doc===E,y=s?Me.fromJSON(R.state,{extensions:K},{history:ot}):Me.create({doc:E,extensions:K}),{anchor:i,head:b}=y.selection.main;(y.selection.ranges.length>1||i!==b)&&(y=y.update({selection:{anchor:b>i?b-1:b}}).state);function x(h){if(!d)return;let F=h.selection.main.head,T=h.doc.lineAt(F);d(T.number,F-T.from+1)}let u=new W({parent:t,state:y});for(let h of["keydown","pointerdown","mousedown"])u.dom.addEventListener(h,()=>{U=-1e9},!0);let k=!1;jr[p]?.().then(({grammar:h})=>{k||u.dispatch({effects:J.reconfigure(h())})},()=>{k||u.dispatch({effects:J.reconfigure(j())})});let z=D>1&&D<=y.doc.lines?y.doc.line(D).to:_r(E,p==="py");s&&!(D>1)?requestAnimationFrame(()=>{k||(u.scrollDOM.scrollTop=R.top)}):z>=0&&u.dispatch({selection:{anchor:z},effects:W.scrollIntoView(z,{y:"center"})}),x(u.state);let G=s&&R.steps||[],oe=0,ee=new ResizeObserver(([h])=>{let F=oe,T=u.scrollDOM;if(oe=h.contentRect.height,k||!F||oe>=F-20)return;let V=u.lineBlockAt(u.state.selection.main.head);V.top>=T.scrollTop&&V.top<T.scrollTop+F&&V.bottom>T.scrollTop+oe-16&&u.dispatch({effects:W.scrollIntoView(u.state.selection.main.head,{y:"end",yMargin:24})})});ee.observe(u.scrollDOM),u.contentDOM.addEventListener("blur",()=>setTimeout(()=>{!k&&document.hasFocus()&&[document.body,u.scrollDOM].includes(document.activeElement)&&u.scrollDOM.matches(":hover")&&u.focus()}));let ce=0,Q=0,S,w,N=[];return{doc:()=>u.state.doc,focus:()=>{U=performance.now(),u.focus()},look(h){u.dispatch({effects:ne.reconfigure(Kr(h))}),u.requestMeasure()},undo(){Jt(u)},leave:()=>({state:u.state.toJSON({history:ot}),top:u.scrollDOM.scrollTop,steps:G,vim:w?w.remember(u):R?.vim}),type(h){u.dispatch(u.state.replaceSelection(h),{userEvent:"input.type",scrollIntoView:!0})},find(){nr(u.state)?(Se(u),u.focus()):gt(u,!1)},diagnostics(h){let{effect:F,first:T}=Rr(u.state,h||[]);u.dispatch({effects:T?[F,W.scrollIntoView(T.from,{y:"center"})]:F})},goto(h,F=1){if(!(h>=1)||h>u.state.doc.lines)return;let T=u.state.doc.line(h),V=Math.min(T.to,T.from+Math.max(0,F-1));u.dispatch({selection:{anchor:V},effects:W.scrollIntoView(V,{y:"center"})}),u.focus()},remap(h){N=h,w?.remap(N)},async vim(h){let F=++ce,T=h&&await import("./cm-vim-DF4JGTSO.js");F===ce&&(w=T,w?.remap?.(N),u.dispatch({effects:Z.reconfigure(w?w.bindings(u,{save:l,run:v,submit:I,quit:A,map:L},G):[])}),w&&(R?.vim&&w.recall(u,s?R.vim:{registers:R.vim.registers}),w.watch(u,P||(()=>{}))))},async intelligence(h){let F=++Q;if(S?.disconnect(),S=void 0,u.dispatch({effects:H.reconfigure([])}),!["manual","auto"].includes(h.mode))return;let{connect:T}=await import("./cm-intelligence-ZMAFINVV.js");F===Q&&(S=T(u,h),u.dispatch({effects:H.reconfigure(S.extensions)}))},command(h){return S?.command(h)},destroy(){k=!0,ee.disconnect(),++ce,++Q,S?.disconnect(),u.destroy()}}}export{hi as createView};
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
