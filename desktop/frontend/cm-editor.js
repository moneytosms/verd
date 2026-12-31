import{e as Pt,f as Ft}from"./cm-chunk-3QCH25ML.js";import{b as Mt,e as Ot,n as jt,o as Ct,q as At,t as Rt}from"./cm-chunk-4O2MSNHA.js";import{D as te,E as bt,G as wt,I as vt,Q as xt,R as _t,S as St,T as Tt,aa as y,ia as It,k as ht,m as Re,o as kt,r as Xe,ra as Nt,u as yt,va as zt,wa as Et,xa as Lt,y as gt,z as Pe,za as Dt}from"./cm-chunk-DAKL345F.js";function tt(t,n,l,u,s,b){this.indented=t,this.column=n,this.type=l,this.info=u,this.align=s,this.prev=b}function Fe(t,n,l,u){var s=t.indented;return t.context&&t.context.type=="statement"&&l!="statement"&&(s=t.context.indented),t.context=new tt(s,n,l,u,null,t.context)}function _e(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function Vt(t,n,l){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,l))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function Ye(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function q(t){var n=t.statementIndentUnit,l=t.dontAlignCalls,u=t.keywords||{},s=t.types||{},b=t.builtin||{},T=t.blockKeywords||{},C=t.defKeywords||{},O=t.atoms||{},A=t.hooks||{},B=t.multiLineStrings,Z=t.indentStatements!==!1,z=t.indentSwitch!==!1,V=t.namespaceSeparator,pe=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,L=t.numberStart||/[\d\.]/,G=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,ne=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,J=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,ie=t.isReservedIdentifier||!1,D,S;function F(p,k){var v=p.next();if(A[v]){var m=A[v](p,k);if(m!==!1)return m}if(v=='"'||v=="'")return k.tokenize=a(v),k.tokenize(p,k);if(L.test(v)){if(p.backUp(1),p.match(G))return"number";p.next()}if(pe.test(v))return D=v,null;if(v=="/"){if(p.eat("*"))return k.tokenize=h,h(p,k);if(p.eat("/"))return p.skipToEnd(),"comment"}if(ne.test(v)){for(;!p.match(/^\/[\/*]/,!1)&&p.eat(ne););return"operator"}if(p.eatWhile(J),V)for(;p.match(V);)p.eatWhile(J);var E=p.current();return re(u,E)?(re(T,E)&&(D="newstatement"),re(C,E)&&(S=!0),"keyword"):re(s,E)?"type":re(b,E)||ie&&ie(E)?(re(T,E)&&(D="newstatement"),"builtin"):re(O,E)?"atom":"variable"}function a(p){return function(k,v){for(var m=!1,E,$=!1;(E=k.next())!=null;){if(E==p&&!m){$=!0;break}m=!m&&E=="\\"}return($||!(m||B))&&(v.tokenize=null),"string"}}function h(p,k){for(var v=!1,m;m=p.next();){if(m=="/"&&v){k.tokenize=null;break}v=m=="*"}return"comment"}function i(p,k){t.typeFirstDefinitions&&p.eol()&&Ye(k.context)&&(k.typeAtEndOfLine=Vt(p,k,p.pos))}return{name:t.name,startState:function(p){return{tokenize:null,context:new tt(-p,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(p,k){var v=k.context;if(p.sol()&&(v.align==null&&(v.align=!1),k.indented=p.indentation(),k.startOfLine=!0),p.eatSpace())return i(p,k),null;D=S=null;var m=(k.tokenize||F)(p,k);if(m=="comment"||m=="meta")return m;if(v.align==null&&(v.align=!0),D==";"||D==":"||D==","&&p.match(/^\s*(?:\/\/.*)?$/,!1))for(;k.context.type=="statement";)_e(k);else if(D=="{")Fe(k,p.column(),"}");else if(D=="[")Fe(k,p.column(),"]");else if(D=="(")Fe(k,p.column(),")");else if(D=="}"){for(;v.type=="statement";)v=_e(k);for(v.type=="}"&&(v=_e(k));v.type=="statement";)v=_e(k)}else D==v.type?_e(k):Z&&((v.type=="}"||v.type=="top")&&D!=";"||v.type=="statement"&&D=="newstatement")&&Fe(k,p.column(),"statement",p.current());if(m=="variable"&&(k.prevToken=="def"||t.typeFirstDefinitions&&Vt(p,k,p.start)&&Ye(k.context)&&p.match(/^\s*\(/,!1))&&(m="def"),A.token){var E=A.token(p,k,m);E!==void 0&&(m=E)}return m=="def"&&t.styleDefs===!1&&(m="variable"),k.startOfLine=!1,k.prevToken=S?"def":m||D,i(p,k),m},indent:function(p,k,v){if(p.tokenize!=F&&p.tokenize!=null||p.typeAtEndOfLine&&Ye(p.context))return null;var m=p.context,E=k&&k.charAt(0),$=E==m.type;if(m.type=="statement"&&E=="}"&&(m=m.prev),t.dontIndentStatements)for(;m.type=="statement"&&t.dontIndentStatements.test(m.info);)m=m.prev;if(A.indent){var ze=A.indent(p,m,k,v.unit);if(typeof ze=="number")return ze}var X=m.prev&&m.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(E)){for(;m.type!="top"&&m.type!="}";)m=m.prev;return m.indented}return m.type=="statement"?m.indented+(E=="{"?0:n||v.unit):m.align&&(!l||m.type!=")")?m.column+($?0:1):m.type==")"&&!$?m.indented+(n||v.unit):m.indented+($?0:v.unit)+(!$&&X&&!/^(?:case|default)\b/.test(k)?v.unit:0)},languageData:{indentOnInput:z?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(u).concat(Object.keys(s)).concat(Object.keys(b)).concat(Object.keys(O)),...t.languageData}}}function d(t){for(var n={},l=t.split(" "),u=0;u<l.length;++u)n[l[u]]=!0;return n}function re(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var Te="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",Kt="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",Ut="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",qt="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",jr=d("int long char short double float unsigned signed void bool"),Cr=d("SEL instancetype id Class Protocol BOOL");function Ie(t){return re(jr,t)||/.+_t$/.test(t)}function Wt(t){return Ie(t)||re(Cr,t)}var Ne="case do else for if switch while struct enum union",Be="struct enum union";function ce(t,n){if(!n.startOfLine)return!1;for(var l,u=null;l=t.peek();){if(l=="\\"&&t.match(/^.$/)){u=ce;break}else if(l=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=u,"meta"}function $e(t,n){return n.prevToken=="type"?"type":!1}function Ke(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function j(t){return t.eatWhile(/[\w\.']/),"number"}function le(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var l=t.match(/^"([^\s\\()]{0,16})\(/);return l?(n.cpp11RawStringDelim=l[1],n.tokenize=$t,$t(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function Gt(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function Bt(t,n){for(var l;(l=t.next())!=null;)if(l=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function $t(t,n){var l=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),u=t.match(new RegExp(".*?\\)"+l+'"'));return u?n.tokenize=null:t.skipToEnd(),"string"}var Ht=q({name:"c",keywords:d(Te),types:Ie,blockKeywords:d(Ne),defKeywords:d(Be),typeFirstDefinitions:!0,atoms:d("NULL true false"),isReservedIdentifier:Ke,hooks:{"#":ce,"*":$e}}),Wr=q({name:"cpp",keywords:d(Te+" "+Kt),types:Ie,blockKeywords:d(Ne+" class try catch"),defKeywords:d(Be+" class namespace"),typeFirstDefinitions:!0,atoms:d("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:Ke,hooks:{"#":ce,"*":$e,u:le,U:le,L:le,R:le,0:j,1:j,2:j,3:j,4:j,5:j,6:j,7:j,8:j,9:j,token:function(t,n,l){if(l=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&Gt(t.current()))return"def"}},namespaceSeparator:"::"}),Gr=q({name:"java",keywords:d("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:d("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:d("catch class do else finally for if switch try while"),defKeywords:d("class interface enum @interface"),typeFirstDefinitions:!0,atoms:d("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=Jt,n.tokenize(t,n)):!1}}}),Qt=q({name:"csharp",keywords:d("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:d("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:d("catch class do else finally for foreach if struct switch try while"),defKeywords:d("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:d("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=Bt,Bt(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function Jt(t,n){for(var l=!1;!t.eol();){if(!l&&t.match('"""')){n.tokenize=null;break}l=t.next()=="\\"&&!l}return"string"}function Se(t){return function(n,l){for(var u;u=n.next();)if(u=="*"&&n.eat("/"))if(t==1){l.tokenize=null;break}else return l.tokenize=Se(t-1),l.tokenize(n,l);else if(u=="/"&&n.eat("*"))return l.tokenize=Se(t+1),l.tokenize(n,l);return"comment"}}var Hr=q({name:"scala",keywords:d("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:d("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:d("catch class enum do else finally for forSome if match switch try while"),defKeywords:d("class enum def object package trait type val var"),atoms:d("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=Jt,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var l=n.context;return l.type=="}"&&l.align&&t.eat(">")?(n.context=new tt(l.indented,l.column,l.type,l.info,null,l.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Se(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function Ar(t){return function(n,l){for(var u=!1,s,b=!1;!n.eol();){if(!t&&!u&&n.match('"')){b=!0;break}if(t&&n.match('"""')){b=!0;break}s=n.next(),!u&&s=="$"&&n.match("{")&&n.skipTo("}"),u=!u&&s=="\\"&&!t}return(b||!t)&&(l.tokenize=null),"string"}}var Zt=q({name:"kotlin",keywords:d("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:d("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:d("catch class do else finally for if where try while enum"),defKeywords:d("class val var object interface fun"),atoms:d("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=Ar(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=Se(1),n.tokenize(t,n)):!1},indent:function(t,n,l,u){var s=l&&l.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&l=="")return t.indented;if(t.prevToken=="operator"&&l!="}"&&t.context.type!="}"||t.prevToken=="variable"&&s=="."||(t.prevToken=="}"||t.prevToken==")")&&s==".")return u*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(l||"").charAt(0)?0:u)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),Qr=q({name:"shader",keywords:d("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:d("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:d("for while do if else struct"),builtin:d("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:d("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":ce}}),Jr=q({name:"nesc",keywords:d(Te+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:Ie,blockKeywords:d(Ne),atoms:d("null true false"),hooks:{"#":ce}}),Zr=q({name:"objectivec",keywords:d(Te+" "+Ut),types:Wt,builtin:d(qt),blockKeywords:d(Ne+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:d(Be+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:d("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ke,hooks:{"#":ce,"*":$e}}),Xr=q({name:"objectivecpp",keywords:d(Te+" "+Ut+" "+Kt),types:Wt,builtin:d(qt),blockKeywords:d(Ne+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:d(Be+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:d("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ke,hooks:{"#":ce,"*":$e,u:le,U:le,L:le,R:le,0:j,1:j,2:j,3:j,4:j,5:j,6:j,7:j,8:j,9:j,token:function(t,n,l){if(l=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&Gt(t.current()))return"def"}},namespaceSeparator:"::"}),Yr=q({name:"squirrel",keywords:d("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:Ie,blockKeywords:d("case catch class else for foreach if switch try while"),defKeywords:d("function local class"),typeFirstDefinitions:!0,atoms:d("true false null"),hooks:{"#":ce}}),Ve=null;function Xt(t){return function(n,l){for(var u=!1,s,b=!1;!n.eol();){if(!u&&n.match('"')&&(t=="single"||n.match('""'))){b=!0;break}if(!u&&n.match("``")){Ve=Xt(t),b=!0;break}s=n.next(),u=t=="single"&&!u&&s=="\\"}return b&&(l.tokenize=null),"string"}}var en=q({name:"ceylon",keywords:d("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:d("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:d("class dynamic function interface module object package value"),builtin:d("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:d("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=Xt(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!Ve||!t.match("`")?!1:(n.tokenize=Ve,Ve=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,l){if((l=="variable"||l=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function Rr(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function Yt(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function Pr(t){return t.interpolationStack?t.interpolationStack.length:0}function et(t,n,l,u){var s=!1;if(n.eat(t))if(n.eat(t))s=!0;else return"string";function b(T,C){for(var O=!1;!T.eol();){if(!u&&!O&&T.peek()=="$")return Rr(C),C.tokenize=Fr,"string";var A=T.next();if(A==t&&!O&&(!s||T.match(t+t))){C.tokenize=null;break}O=!u&&!O&&A=="\\"}return"string"}return l.tokenize=b,b(n,l)}function Fr(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=Vr,null}function Vr(t,n){return t.eatWhile(/[\w_]/),n.tokenize=Yt(n),"variable"}var tn=q({name:"dart",keywords:d("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:d("try catch finally do else for if switch while"),builtin:d("void bool num int double dynamic var String Null Never"),atoms:d("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return et("'",t,n,!1)},'"':function(t,n){return et('"',t,n,!1)},r:function(t,n){var l=t.peek();return l=="'"||l=='"'?et(t.next(),t,n,!0):!1},"}":function(t,n){return Pr(n)>0?(n.tokenize=Yt(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Se(1),n.tokenize(t,n)):!1},token:function(t,n,l){if(l=="variable"){var u=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(u.test(t.current()))return"type"}}}});function Ue(t){var n=t.statementIndent,l=t.jsonld,u=t.json||l,s=t.typescript,b=t.wordCharacters||/[\w$\xa1-\uffff]/,T=(function(){function e(U){return{type:U,style:"keyword"}}var r=e("keyword a"),o=e("keyword b"),c=e("keyword c"),f=e("keyword d"),_=e("operator"),N={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:o,do:o,try:o,finally:o,return:f,break:f,continue:f,new:e("new"),delete:c,void:c,throw:c,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:_,typeof:_,instanceof:_,true:N,false:N,null:N,undefined:N,NaN:N,Infinity:N,this:e("this"),class:e("class"),super:e("atom"),yield:c,export:e("export"),import:e("import"),extends:c,await:c}})(),C=/[+\-*&%=<>!?|~^@]/,O=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function A(e){for(var r=!1,o,c=!1;(o=e.next())!=null;){if(!r){if(o=="/"&&!c)return;o=="["?c=!0:c&&o=="]"&&(c=!1)}r=!r&&o=="\\"}}var B,Z;function z(e,r,o){return B=e,Z=o,r}function V(e,r){var o=e.next();if(o=='"'||o=="'")return r.tokenize=pe(o),r.tokenize(e,r);if(o=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return z("number","number");if(o=="."&&e.match(".."))return z("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(o))return z(o);if(o=="="&&e.eat(">"))return z("=>","operator");if(o=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return z("number","number");if(/\d/.test(o))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),z("number","number");if(o=="/")return e.eat("*")?(r.tokenize=L,L(e,r)):e.eat("/")?(e.skipToEnd(),z("comment","comment")):Or(e,r,1)?(A(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),z("regexp","string.special")):(e.eat("="),z("operator","operator",e.current()));if(o=="`")return r.tokenize=G,G(e,r);if(o=="#"&&e.peek()=="!")return e.skipToEnd(),z("meta","meta");if(o=="#"&&e.eatWhile(b))return z("variable","property");if(o=="<"&&e.match("!--")||o=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),z("comment","comment");if(C.test(o))return(o!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(o=="!"||o=="=")&&e.eat("="):/[<>*+\-|&?]/.test(o)&&(e.eat(o),o==">"&&e.eat(o))),o=="?"&&e.eat(".")?z("."):z("operator","operator",e.current());if(b.test(o)){e.eatWhile(b);var c=e.current();if(r.lastType!="."){if(T.propertyIsEnumerable(c)){var f=T[c];return z(f.type,f.style,c)}if(c=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return z("async","keyword",c)}return z("variable","variable",c)}}function pe(e){return function(r,o){var c=!1,f;if(l&&r.peek()=="@"&&r.match(O))return o.tokenize=V,z("jsonld-keyword","meta");for(;(f=r.next())!=null&&!(f==e&&!c);)c=!c&&f=="\\";return c||(o.tokenize=V),z("string","string")}}function L(e,r){for(var o=!1,c;c=e.next();){if(c=="/"&&o){r.tokenize=V;break}o=c=="*"}return z("comment","comment")}function G(e,r){for(var o=!1,c;(c=e.next())!=null;){if(!o&&(c=="`"||c=="$"&&e.eat("{"))){r.tokenize=V;break}o=!o&&c=="\\"}return z("quasi","string.special",e.current())}var ne="([{}])";function J(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var o=e.string.indexOf("=>",e.start);if(!(o<0)){if(s){var c=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,o));c&&(o=c.index)}for(var f=0,_=!1,N=o-1;N>=0;--N){var U=e.string.charAt(N),W=ne.indexOf(U);if(W>=0&&W<3){if(!f){++N;break}if(--f==0){U=="("&&(_=!0);break}}else if(W>=3&&W<6)++f;else if(b.test(U))_=!0;else if(/["'\/`]/.test(U))for(;;--N){if(N==0)return;var xe=e.string.charAt(N-1);if(xe==U&&e.string.charAt(N-2)!="\\"){N--;break}}else if(_&&!f){++N;break}}_&&!f&&(r.fatArrowAt=N)}}var ie={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function D(e,r,o,c,f,_){this.indented=e,this.column=r,this.type=o,this.prev=f,this.info=_,c!=null&&(this.align=c)}function S(e,r){for(var o=e.localVars;o;o=o.next)if(o.name==r)return!0;for(var c=e.context;c;c=c.prev)for(var o=c.vars;o;o=o.next)if(o.name==r)return!0}function F(e,r,o,c,f){var _=e.cc;for(a.state=e,a.stream=f,a.marked=null,a.cc=_,a.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var N=_.length?_.pop():u?M:R;if(N(o,c)){for(;_.length&&_[_.length-1].lex;)_.pop()();return a.marked?a.marked:o=="variable"&&S(e,c)?"variableName.local":r}}}var a={state:null,column:null,marked:null,cc:null};function h(){for(var e=arguments.length-1;e>=0;e--)a.cc.push(arguments[e])}function i(){return h.apply(null,arguments),!0}function p(e,r){for(var o=r;o;o=o.next)if(o.name==e)return!0;return!1}function k(e){var r=a.state;if(a.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var o=v(e,r.context);if(o!=null){r.context=o;return}}else if(!p(e,r.localVars)){r.localVars=new $(e,r.localVars);return}}t.globalVars&&!p(e,r.globalVars)&&(r.globalVars=new $(e,r.globalVars))}function v(e,r){if(r)if(r.block){var o=v(e,r.prev);return o?o==r.prev?r:new E(o,r.vars,!0):null}else return p(e,r.vars)?r:new E(r.prev,new $(e,r.vars),!1);else return null}function m(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function E(e,r,o){this.prev=e,this.vars=r,this.block=o}function $(e,r){this.name=e,this.next=r}var ze=new $("this",new $("arguments",null));function X(){a.state.context=new E(a.state.context,a.state.localVars,!1),a.state.localVars=ze}function Ee(){a.state.context=new E(a.state.context,a.state.localVars,!0),a.state.localVars=null}X.lex=Ee.lex=!0;function H(){a.state.localVars=a.state.context.vars,a.state.context=a.state.context.prev}H.lex=!0;function w(e,r){var o=function(){var c=a.state,f=c.indented;if(c.lexical.type=="stat")f=c.lexical.indented;else for(var _=c.lexical;_&&_.type==")"&&_.align;_=_.prev)f=_.indented;c.lexical=new D(f,a.stream.column(),e,null,c.lexical,r)};return o.lex=!0,o}function g(){var e=a.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}g.lex=!0;function x(e){function r(o){return o==e?i():e==";"||o=="}"||o==")"||o=="]"?h():i(r)}return r}function R(e,r){return e=="var"?i(w("vardef",r),Je,x(";"),g):e=="keyword a"?i(w("form"),We,R,g):e=="keyword b"?i(w("form"),R,g):e=="keyword d"?a.stream.match(/^\s*$/,!1)?i():i(w("stat"),me,x(";"),g):e=="debugger"?i(x(";")):e=="{"?i(w("}"),Ee,Me,g,H):e==";"?i():e=="if"?(a.state.lexical.info=="else"&&a.state.cc[a.state.cc.length-1]==g&&a.state.cc.pop()(),i(w("form"),We,R,g,ct)):e=="function"?i(ae):e=="for"?i(w("form"),Ee,st,R,H,g):e=="class"||s&&r=="interface"?(a.marked="keyword",i(w("form",e=="class"?e:r),ft,g)):e=="variable"?s&&r=="declare"?(a.marked="keyword",i(R)):s&&(r=="module"||r=="enum"||r=="type")&&a.stream.match(/^\s*\w/,!1)?(a.marked="keyword",r=="enum"?i(mt):r=="type"?i(ut,x("operator"),I,x(";")):i(w("form"),Q,x("{"),w("}"),Me,g,g)):s&&r=="namespace"?(a.marked="keyword",i(w("form"),M,R,g)):s&&r=="abstract"?(a.marked="keyword",i(R)):i(w("stat"),mr):e=="switch"?i(w("form"),We,x("{"),w("}","switch"),Ee,Me,g,g,H):e=="case"?i(M,x(":")):e=="default"?i(x(":")):e=="catch"?i(w("form"),X,sr,R,g,H):e=="export"?i(w("stat"),Nr,g):e=="import"?i(w("stat"),zr,g):e=="async"?i(R):r=="@"?i(M,R):h(w("stat"),M,x(";"),g)}function sr(e){if(e=="(")return i(de,x(")"))}function M(e,r){return nt(e,r,!1)}function K(e,r){return nt(e,r,!0)}function We(e){return e!="("?h():i(w(")"),me,x(")"),g)}function nt(e,r,o){if(a.state.fatArrowAt==a.stream.start){var c=o?ot:it;if(e=="(")return i(X,w(")"),P(de,")"),g,x("=>"),c,H);if(e=="variable")return h(X,Q,x("=>"),c,H)}var f=o?he:ue;return ie.hasOwnProperty(e)?i(f):e=="function"?i(ae,f):e=="class"||s&&r=="interface"?(a.marked="keyword",i(w("form"),Ir,g)):e=="keyword c"||e=="async"?i(o?K:M):e=="("?i(w(")"),me,x(")"),g,f):e=="operator"||e=="spread"?i(o?K:M):e=="["?i(w("]"),Lr,g,f):e=="{"?we(De,"}",null,f):e=="quasi"?h(Le,f):e=="new"?i(fr(o)):i()}function me(e){return e.match(/[;\}\)\],]/)?h():h(M)}function ue(e,r){return e==","?i(me):he(e,r,!1)}function he(e,r,o){var c=o==!1?ue:he,f=o==!1?M:K;if(e=="=>")return i(X,o?ot:it,H);if(e=="operator")return/\+\+|--/.test(r)||s&&r=="!"?i(c):s&&r=="<"&&a.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(w(">"),P(I,">"),g,c):r=="?"?i(M,x(":"),f):i(f);if(e=="quasi")return h(Le,c);if(e!=";"){if(e=="(")return we(K,")","call",c);if(e==".")return i(hr,c);if(e=="[")return i(w("]"),me,x("]"),g,c);if(s&&r=="as")return a.marked="keyword",i(I,c);if(e=="regexp")return a.state.lastType=a.marked="operator",a.stream.backUp(a.stream.pos-a.stream.start-1),i(f)}}function Le(e,r){return e!="quasi"?h():r.slice(r.length-2)!="${"?i(Le):i(me,ur)}function ur(e){if(e=="}")return a.marked="string.special",a.state.tokenize=G,i(Le)}function it(e){return J(a.stream,a.state),h(e=="{"?R:M)}function ot(e){return J(a.stream,a.state),h(e=="{"?R:K)}function fr(e){return function(r){return r=="."?i(e?pr:dr):r=="variable"&&s?i(vr,e?he:ue):h(e?K:M)}}function dr(e,r){if(r=="target")return a.marked="keyword",i(ue)}function pr(e,r){if(r=="target")return a.marked="keyword",i(he)}function mr(e){return e==":"?i(g,R):h(ue,x(";"),g)}function hr(e){if(e=="variable")return a.marked="property",i()}function De(e,r){if(e=="async")return a.marked="property",i(De);if(e=="variable"||a.style=="keyword"){if(a.marked="property",r=="get"||r=="set")return i(kr);var o;return s&&a.state.fatArrowAt==a.stream.start&&(o=a.stream.match(/^\s*:\s*/,!1))&&(a.state.fatArrowAt=a.stream.pos+o[0].length),i(fe)}else{if(e=="number"||e=="string")return a.marked=l?"property":a.style+" property",i(fe);if(e=="jsonld-keyword")return i(fe);if(s&&m(r))return a.marked="keyword",i(De);if(e=="[")return i(M,ke,x("]"),fe);if(e=="spread")return i(K,fe);if(r=="*")return a.marked="keyword",i(De);if(e==":")return h(fe)}}function kr(e){return e!="variable"?h(fe):(a.marked="property",i(ae))}function fe(e){if(e==":")return i(K);if(e=="(")return h(ae)}function P(e,r,o){function c(f,_){if(o?o.indexOf(f)>-1:f==","){var N=a.state.lexical;return N.info=="call"&&(N.pos=(N.pos||0)+1),i(function(U,W){return U==r||W==r?h():h(e)},c)}return f==r||_==r?i():o&&o.indexOf(";")>-1?h(e):i(x(r))}return function(f,_){return f==r||_==r?i():h(e,c)}}function we(e,r,o){for(var c=3;c<arguments.length;c++)a.cc.push(arguments[c]);return i(w(r,o),P(e,r),g)}function Me(e){return e=="}"?i():h(R,Me)}function ke(e,r){if(s){if(e==":")return i(I);if(r=="?")return i(ke)}}function yr(e,r){if(s&&(e==":"||r=="in"))return i(I)}function at(e){if(s&&e==":")return a.stream.match(/^\s*\w+\s+is\b/,!1)?i(M,gr,I):i(I)}function gr(e,r){if(r=="is")return a.marked="keyword",i()}function I(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return a.marked="keyword",i(r=="typeof"?K:I);if(e=="variable"||r=="void")return a.marked="type",i(Y);if(r=="|"||r=="&")return i(I);if(e=="string"||e=="number"||e=="atom")return i(Y);if(e=="[")return i(w("]"),P(I,"]",","),g,Y);if(e=="{")return i(w("}"),Ge,g,Y);if(e=="(")return i(P(Qe,")"),br,Y);if(e=="<")return i(P(I,">"),I);if(e=="quasi")return h(He,Y)}function br(e){if(e=="=>")return i(I)}function Ge(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Ge):h(ve,Ge)}function ve(e,r){if(e=="variable"||a.style=="keyword")return a.marked="property",i(ve);if(r=="?"||e=="number"||e=="string")return i(ve);if(e==":")return i(I);if(e=="[")return i(x("variable"),yr,x("]"),ve);if(e=="(")return h(ge,ve);if(!e.match(/[;\}\)\],]/))return i()}function He(e,r){return e!="quasi"?h():r.slice(r.length-2)!="${"?i(He):i(I,wr)}function wr(e){if(e=="}")return a.marked="string.special",a.state.tokenize=G,i(He)}function Qe(e,r){return e=="variable"&&a.stream.match(/^\s*[?:]/,!1)||r=="?"?i(Qe):e==":"?i(I):e=="spread"?i(Qe):h(I)}function Y(e,r){if(r=="<")return i(w(">"),P(I,">"),g,Y);if(r=="|"||e=="."||r=="&")return i(I);if(e=="[")return i(I,x("]"),Y);if(r=="extends"||r=="implements")return a.marked="keyword",i(I);if(r=="?")return i(I,x(":"),I)}function vr(e,r){if(r=="<")return i(w(">"),P(I,">"),g,Y)}function Oe(){return h(I,xr)}function xr(e,r){if(r=="=")return i(I)}function Je(e,r){return r=="enum"?(a.marked="keyword",i(mt)):h(Q,ke,oe,Sr)}function Q(e,r){if(s&&m(r))return a.marked="keyword",i(Q);if(e=="variable")return k(r),i();if(e=="spread")return i(Q);if(e=="[")return we(_r,"]");if(e=="{")return we(lt,"}")}function lt(e,r){return e=="variable"&&!a.stream.match(/^\s*:/,!1)?(k(r),i(oe)):(e=="variable"&&(a.marked="property"),e=="spread"?i(Q):e=="}"?h():e=="["?i(M,x("]"),x(":"),lt):i(x(":"),Q,oe))}function _r(){return h(Q,oe)}function oe(e,r){if(r=="=")return i(K)}function Sr(e){if(e==",")return i(Je)}function ct(e,r){if(e=="keyword b"&&r=="else")return i(w("form","else"),R,g)}function st(e,r){if(r=="await")return i(st);if(e=="(")return i(w(")"),Tr,g)}function Tr(e){return e=="var"?i(Je,ye):e=="variable"?i(ye):h(ye)}function ye(e,r){return e==")"?i():e==";"?i(ye):r=="in"||r=="of"?(a.marked="keyword",i(M,ye)):h(M,ye)}function ae(e,r){if(r=="*")return a.marked="keyword",i(ae);if(e=="variable")return k(r),i(ae);if(e=="(")return i(X,w(")"),P(de,")"),g,at,R,H);if(s&&r=="<")return i(w(">"),P(Oe,">"),g,ae)}function ge(e,r){if(r=="*")return a.marked="keyword",i(ge);if(e=="variable")return k(r),i(ge);if(e=="(")return i(X,w(")"),P(de,")"),g,at,H);if(s&&r=="<")return i(w(">"),P(Oe,">"),g,ge)}function ut(e,r){if(e=="keyword"||e=="variable")return a.marked="type",i(ut);if(r=="<")return i(w(">"),P(Oe,">"),g)}function de(e,r){return r=="@"&&i(M,de),e=="spread"?i(de):s&&m(r)?(a.marked="keyword",i(de)):s&&e=="this"?i(ke,oe):h(Q,ke,oe)}function Ir(e,r){return e=="variable"?ft(e,r):je(e,r)}function ft(e,r){if(e=="variable")return k(r),i(je)}function je(e,r){if(r=="<")return i(w(">"),P(Oe,">"),g,je);if(r=="extends"||r=="implements"||s&&e==",")return r=="implements"&&(a.marked="keyword"),i(s?I:M,je);if(e=="{")return i(w("}"),ee,g)}function ee(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||s&&m(r))&&a.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return a.marked="keyword",i(ee);if(e=="variable"||a.style=="keyword")return a.marked="property",i(Ce,ee);if(e=="number"||e=="string")return i(Ce,ee);if(e=="[")return i(M,ke,x("]"),Ce,ee);if(r=="*")return a.marked="keyword",i(ee);if(s&&e=="(")return h(ge,ee);if(e==";"||e==",")return i(ee);if(e=="}")return i();if(r=="@")return i(M,ee)}function Ce(e,r){if(r=="!"||r=="?")return i(Ce);if(e==":")return i(I,oe);if(r=="=")return i(K);var o=a.state.lexical.prev,c=o&&o.info=="interface";return h(c?ge:ae)}function Nr(e,r){return r=="*"?(a.marked="keyword",i(Ze,x(";"))):r=="default"?(a.marked="keyword",i(M,x(";"))):e=="{"?i(P(dt,"}"),Ze,x(";")):h(R)}function dt(e,r){if(r=="as")return a.marked="keyword",i(x("variable"));if(e=="variable")return h(K,dt)}function zr(e){return e=="string"?i():e=="("?h(M):e=="."?h(ue):h(Ae,pt,Ze)}function Ae(e,r){return e=="{"?we(Ae,"}"):(e=="variable"&&k(r),r=="*"&&(a.marked="keyword"),i(Er))}function pt(e){if(e==",")return i(Ae,pt)}function Er(e,r){if(r=="as")return a.marked="keyword",i(Ae)}function Ze(e,r){if(r=="from")return a.marked="keyword",i(M)}function Lr(e){return e=="]"?i():h(P(K,"]"))}function mt(){return h(w("form"),Q,x("{"),w("}"),P(Dr,"}"),g,g)}function Dr(){return h(Q,oe)}function Mr(e,r){return e.lastType=="operator"||e.lastType==","||C.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function Or(e,r,o){return r.tokenize==V&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(o||0)))}return{name:t.name,startState:function(e){var r={tokenize:V,lastType:"sof",cc:[],lexical:new D(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new E(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),J(e,r)),r.tokenize!=L&&e.eatSpace())return null;var o=r.tokenize(e,r);return B=="comment"?o:(r.lastType=B=="operator"&&(Z=="++"||Z=="--")?"incdec":B,F(r,o,B,Z,e))},indent:function(e,r,o){if(e.tokenize==L||e.tokenize==G)return null;if(e.tokenize!=V)return 0;var c=r&&r.charAt(0),f=e.lexical,_;if(!/^\s*else\b/.test(r))for(var N=e.cc.length-1;N>=0;--N){var U=e.cc[N];if(U==g)f=f.prev;else if(U!=ct&&U!=H)break}for(;(f.type=="stat"||f.type=="form")&&(c=="}"||(_=e.cc[e.cc.length-1])&&(_==ue||_==he)&&!/^[,\.=+\-*:?[\(]/.test(r));)f=f.prev;n&&f.type==")"&&f.prev.type=="stat"&&(f=f.prev);var W=f.type,xe=c==W;return W=="vardef"?f.indented+(e.lastType=="operator"||e.lastType==","?f.info.length+1:0):W=="form"&&c=="{"?f.indented:W=="form"?f.indented+o.unit:W=="stat"?f.indented+(Mr(e,r)?n||o.unit:0):f.info=="switch"&&!xe&&t.doubleIndentSwitch!=!1?f.indented+(/^(?:case|default)\b/.test(r)?o.unit:2*o.unit):f.align?f.column+(xe?0:1):f.indented+(xe?0:o.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:u?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var nn=Ue({name:"javascript"}),on=Ue({name:"json",json:!0}),an=Ue({name:"json",jsonld:!0}),er=Ue({name:"typescript",typescript:!0});var tr=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g;function rr(t,n){return n?$r(t):Br(t)}function Br(t){for(let n of["solve","main"]){let l=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!l)continue;let u=l.index+l[0].length;tr.lastIndex=u;let s=1,b=-1,T;for(;s&&(T=tr.exec(t));)T[0]==="{"?s++:T[0]==="}"&&!--s&&(b=T.index);if(!(b<0))return nr(t,u,b)}return-1}function $r(t){for(let n of["solve","main"]){let l=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!l)continue;let u=l.index+l[0].length,s=u;for(let b of t.slice(u+1).split(`
`)){if(b.trim()&&b.length-b.trimStart().length<=l[1].length)break;s+=b.length+1}return nr(t,u,Math.min(s,t.length))}return-1}function nr(t,n,l){let u=n,s=-1,b=-1,T=t.slice(n,l).split(`
`);for(let C=0;C<T.length;C++){let O=T[C],A=u+O.length;(C&&C<T.length-1||C&&O.trim())&&(O.trim()?/^\s*(return\b|pass\s*$)/.test(O)||(s=u+O.trimEnd().length):O&&b<0&&(b=A)),u=A+1}return b>=0?b:s>=0?s:n}var ir=kt.define(),rt=class extends gt{constructor(n,l){super(),this.severity=n,this.text=l}eq(n){return n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+this.severity,n.setAttribute("role","note"),n.textContent=this.text,n}},qe=class extends xt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},Kr={error:new qe("error"),warning:new qe("warning")},Ur=ht.define({create:()=>[],update(t,n){for(let l of n.effects)if(l.is(ir))return l.value;return!n.docChanged||!t.length?t:t.filter(l=>{let u=n.startState.doc.lineAt(l.from);return!n.changes.touchesRange(u.from,u.to)}).map(l=>({...l,from:n.changes.mapPos(l.from,1)}))},provide:t=>[te.decorations.compute([t],n=>{let l=[];for(let u of n.field(t)){let s=n.doc.lineAt(u.from);l.push(Pe.line({class:"cm-diag-line cm-diag-"+u.severity}).range(s.from)),l.push(Pe.widget({widget:new rt(u.severity,u.message),block:!0,side:1}).range(s.to))}return Pe.set(l,!0)}),_t.compute([t],n=>yt.of(n.field(t).map(l=>Kr[l.severity].range(l.from)),!0))]}),or=Ur;function ar(t,n){let l=new Map;for(let s of n){if(!(s.line>=1)||s.line>t.doc.lines)continue;let b=s.severity==="warning"?"warning":"error",T=l.get(s.line);T?(T.message.length<600&&(T.message+=`
`+s.message),b==="error"&&(T.severity=b)):l.set(s.line,{from:t.doc.line(s.line).from,severity:b,message:String(s.message),column:s.column})}let u=[...l.values()].sort((s,b)=>s.from-b.from);return{effect:ir.of(u),first:u.find(s=>s.severity==="error")||u[0]}}var be=()=>import("./cm-cpp-DI5EPGDC.js"),lr={c:be,cpp:be,cc:be,cxx:be,h:be,hpp:be,py:()=>import("./cm-python-6YRESNJW.js"),java:()=>import("./cm-java-YYRMMB4A.js"),rs:()=>import("./cm-rust-PBPXJH3L.js"),go:()=>import("./cm-go-L74C42P3.js"),js:()=>import("./cm-javascript-ILJN2NOF.js")},cr={c:Ht,cs:Qt,kt:Zt,ts:er},se=(t,n,l)=>({tag:t,color:"var(--syn-"+n+")",...l}),qr=zt.define([se([y.keyword,y.modifier,y.controlKeyword,y.definitionKeyword,y.moduleKeyword,y.operatorKeyword,y.self],"kw"),se([y.typeName,y.className,y.namespace,y.standard(y.typeName)],"type"),se([y.function(y.variableName),y.function(y.propertyName),y.function(y.definition(y.variableName)),y.macroName,y.standard(y.variableName)],"fn"),se([y.string,y.character,y.special(y.string),y.regexp,y.escape],"str"),se([y.number,y.bool,y.null,y.atom],"num"),se([y.meta,y.processingInstruction,y.annotation],"meta"),se(y.comment,"com",{fontStyle:"italic"}),se([y.operator,y.definitionOperator,y.compareOperator,y.arithmeticOperator,y.logicOperator,y.updateOperator],"op"),{tag:[y.punctuation,y.separator,y.bracket],color:"var(--quiet)"},{tag:[y.variableName,y.propertyName],color:"var(--ink)"}]);function _n(t,{source:n,path:l,onChange:u,onSave:s,onPosition:b,line:T=1}){let C=new Re,O=new Re,A=new Re,B=l.split(".").pop(),Z=()=>cr[B]?Dt.define(cr[B]):[],z=n.replace(/\r\n?/g,`
`),V=Xe.create({doc:z,extensions:[C.of([]),O.of([]),St(),Tt(),vt(),Mt(),wt(),At(),Lt(),Pt(),Nt(),It.of("    "),Xe.tabSize.of(4),A.of(lr[B]?[]:Z()),Et(qr),or,bt.of([...Ft,...jt,...Ot,...Rt,Ct]),te.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),te.updateListener.of(S=>{S.docChanged&&u(S.state.doc),(S.docChanged||S.selectionSet)&&pe(S.state)})]});function pe(S){if(!b)return;let F=S.selection.main.head,a=S.doc.lineAt(F);b(a.number,F-a.from+1)}let L=new te({parent:t,state:V}),G=!1;lr[B]?.().then(({grammar:S})=>{G||L.dispatch({effects:A.reconfigure(S())})},()=>{G||L.dispatch({effects:A.reconfigure(Z())})});let ne=T>1&&T<=V.doc.lines?V.doc.line(T).to:rr(z,B==="py");ne>=0&&L.dispatch({selection:{anchor:ne},effects:te.scrollIntoView(ne,{y:"center"})}),pe(L.state);let J=0,ie=0,D;return{doc:()=>L.state.doc,focus:()=>L.focus(),diagnostics(S){let{effect:F,first:a}=ar(L.state,S||[]);L.dispatch({effects:a?[F,te.scrollIntoView(a.from,{y:"center"})]:F})},goto(S,F=1){if(!(S>=1)||S>L.state.doc.lines)return;let a=L.state.doc.line(S),h=Math.min(a.to,a.from+Math.max(0,F-1));L.dispatch({selection:{anchor:h},effects:te.scrollIntoView(h,{y:"center"})}),L.focus()},async vim(S){let F=++J,a=S?(await import("./cm-vim-PUMFZYNG.js")).bindings(L,s):[];F===J&&L.dispatch({effects:C.reconfigure(a)})},async intelligence(S){let F=++ie;if(D?.disconnect(),D=void 0,L.dispatch({effects:O.reconfigure([])}),!["manual","auto"].includes(S.mode))return;let{connect:a}=await import("./cm-intelligence-74ZJLC2X.js");F===ie&&(D=a(L,S),L.dispatch({effects:O.reconfigure(D.extensions)}))},command(S){return D?.command(S)},destroy(){G=!0,++J,++ie,D?.disconnect(),L.destroy()}}}export{_n as createView};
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
