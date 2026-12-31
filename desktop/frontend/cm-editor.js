import{e as lr,f as sr}from"./cm-chunk-SGR2ANLZ.js";import{A as st,B as ct,C as ir,D as or,E as Se,F as ar,b as Qt,c as ot,d as Jt,h as Zt,q as Xt,r as Yt,t as er,u as tr,v as rr,w as at,x as Ue,y as nr,z as lt}from"./cm-chunk-WCNTZADA.js";import{Aa as Gt,D as H,E as Ot,G as Ct,I as Rt,Q as Pt,R as jt,S as Ft,T as Kt,aa as S,ia as Vt,ja as Bt,k as Dt,ka as $t,l as it,m as Ee,o as Lt,r as Be,sa as Ut,u as zt,wa as qt,xa as Wt,y as At,ya as Ht,z as $e}from"./cm-chunk-AEF44JBX.js";function dt(t,n,o,c,l,p){this.indented=t,this.column=n,this.type=o,this.info=c,this.align=l,this.prev=p}function qe(t,n,o,c){var l=t.indented;return t.context&&t.context.type=="statement"&&o!="statement"&&(l=t.context.indented),t.context=new dt(l,n,o,c,null,t.context)}function Me(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function cr(t,n,o){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,o))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function ut(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function ee(t){var n=t.statementIndentUnit,o=t.dontAlignCalls,c=t.keywords||{},l=t.types||{},p=t.builtin||{},x=t.blockKeywords||{},N=t.defKeywords||{},z=t.atoms||{},L=t.hooks||{},P=t.multiLineStrings,$=t.indentStatements!==!1,M=t.indentSwitch!==!1,R=t.namespaceSeparator,ne=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,J=t.numberStart||/[\d\.]/,G=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,Q=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,m=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,j=t.isReservedIdentifier||!1,I,V;function B(y,u){var _=y.next();if(L[_]){var k=L[_](y,u);if(k!==!1)return k}if(_=='"'||_=="'")return u.tokenize=s(_),u.tokenize(y,u);if(J.test(_)){if(y.backUp(1),y.match(G))return"number";y.next()}if(ne.test(_))return I=_,null;if(_=="/"){if(y.eat("*"))return u.tokenize=b,b(y,u);if(y.eat("/"))return y.skipToEnd(),"comment"}if(Q.test(_)){for(;!y.match(/^\/[\/*]/,!1)&&y.eat(Q););return"operator"}if(y.eatWhile(m),R)for(;y.match(R);)y.eatWhile(m);var A=y.current();return le(c,A)?(le(x,A)&&(I="newstatement"),le(N,A)&&(V=!0),"keyword"):le(l,A)?"type":le(p,A)||j&&j(A)?(le(x,A)&&(I="newstatement"),"builtin"):le(z,A)?"atom":"variable"}function s(y){return function(u,_){for(var k=!1,A,U=!1;(A=u.next())!=null;){if(A==y&&!k){U=!0;break}k=!k&&A=="\\"}return(U||!(k||P))&&(_.tokenize=null),"string"}}function b(y,u){for(var _=!1,k;k=y.next();){if(k=="/"&&_){u.tokenize=null;break}_=k=="*"}return"comment"}function i(y,u){t.typeFirstDefinitions&&y.eol()&&ut(u.context)&&(u.typeAtEndOfLine=cr(y,u,y.pos))}return{name:t.name,startState:function(y){return{tokenize:null,context:new dt(-y,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(y,u){var _=u.context;if(y.sol()&&(_.align==null&&(_.align=!1),u.indented=y.indentation(),u.startOfLine=!0),y.eatSpace())return i(y,u),null;I=V=null;var k=(u.tokenize||B)(y,u);if(k=="comment"||k=="meta")return k;if(_.align==null&&(_.align=!0),I==";"||I==":"||I==","&&y.match(/^\s*(?:\/\/.*)?$/,!1))for(;u.context.type=="statement";)Me(u);else if(I=="{")qe(u,y.column(),"}");else if(I=="[")qe(u,y.column(),"]");else if(I=="(")qe(u,y.column(),")");else if(I=="}"){for(;_.type=="statement";)_=Me(u);for(_.type=="}"&&(_=Me(u));_.type=="statement";)_=Me(u)}else I==_.type?Me(u):$&&((_.type=="}"||_.type=="top")&&I!=";"||_.type=="statement"&&I=="newstatement")&&qe(u,y.column(),"statement",y.current());if(k=="variable"&&(u.prevToken=="def"||t.typeFirstDefinitions&&cr(y,u,y.start)&&ut(u.context)&&y.match(/^\s*\(/,!1))&&(k="def"),L.token){var A=L.token(y,u,k);A!==void 0&&(k=A)}return k=="def"&&t.styleDefs===!1&&(k="variable"),u.startOfLine=!1,u.prevToken=V?"def":k||I,i(y,u),k},indent:function(y,u,_){if(y.tokenize!=B&&y.tokenize!=null||y.typeAtEndOfLine&&ut(y.context))return null;var k=y.context,A=u&&u.charAt(0),U=A==k.type;if(k.type=="statement"&&A=="}"&&(k=k.prev),t.dontIndentStatements)for(;k.type=="statement"&&t.dontIndentStatements.test(k.info);)k=k.prev;if(L.indent){var me=L.indent(y,k,u,_.unit);if(typeof me=="number")return me}var Z=k.prev&&k.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(A)){for(;k.type!="top"&&k.type!="}";)k=k.prev;return k.indented}return k.type=="statement"?k.indented+(A=="{"?0:n||_.unit):k.align&&(!o||k.type!=")")?k.column+(U?0:1):k.type==")"&&!U?k.indented+(n||_.unit):k.indented+(U?0:_.unit)+(!U&&Z&&!/^(?:case|default)\b/.test(u)?_.unit:0)},languageData:{indentOnInput:M?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(c).concat(Object.keys(l)).concat(Object.keys(p)).concat(Object.keys(z)),...t.languageData}}}function g(t){for(var n={},o=t.split(" "),c=0;c<o.length;++c)n[o[c]]=!0;return n}function le(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var Le="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",dr="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",pr="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",mr="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",dn=g("int long char short double float unsigned signed void bool"),pn=g("SEL instancetype id Class Protocol BOOL");function ze(t){return le(dn,t)||/.+_t$/.test(t)}function hr(t){return ze(t)||le(pn,t)}var Ae="case do else for if switch while struct enum union",He="struct enum union";function de(t,n){if(!n.startOfLine)return!1;for(var o,c=null;o=t.peek();){if(o=="\\"&&t.match(/^.$/)){c=de;break}else if(o=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=c,"meta"}function Ge(t,n){return n.prevToken=="type"?"type":!1}function Qe(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function K(t){return t.eatWhile(/[\w\.']/),"number"}function fe(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var o=t.match(/^"([^\s\\()]{0,16})\(/);return o?(n.cpp11RawStringDelim=o[1],n.tokenize=fr,fr(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function gr(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function ur(t,n){for(var o;(o=t.next())!=null;)if(o=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function fr(t,n){var o=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),c=t.match(new RegExp(".*?\\)"+o+'"'));return c?n.tokenize=null:t.skipToEnd(),"string"}var yr=ee({name:"c",keywords:g(Le),types:ze,blockKeywords:g(Ae),defKeywords:g(He),typeFirstDefinitions:!0,atoms:g("NULL true false"),isReservedIdentifier:Qe,hooks:{"#":de,"*":Ge}}),Mn=ee({name:"cpp",keywords:g(Le+" "+dr),types:ze,blockKeywords:g(Ae+" class try catch"),defKeywords:g(He+" class namespace"),typeFirstDefinitions:!0,atoms:g("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:Qe,hooks:{"#":de,"*":Ge,u:fe,U:fe,L:fe,R:fe,0:K,1:K,2:K,3:K,4:K,5:K,6:K,7:K,8:K,9:K,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&gr(t.current()))return"def"}},namespaceSeparator:"::"}),Dn=ee({name:"java",keywords:g("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:g("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:g("catch class do else finally for if switch try while"),defKeywords:g("class interface enum @interface"),typeFirstDefinitions:!0,atoms:g("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=br,n.tokenize(t,n)):!1}}}),kr=ee({name:"csharp",keywords:g("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:g("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:g("catch class do else finally for foreach if struct switch try while"),defKeywords:g("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:g("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=ur,ur(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function br(t,n){for(var o=!1;!t.eol();){if(!o&&t.match('"""')){n.tokenize=null;break}o=t.next()=="\\"&&!o}return"string"}function De(t){return function(n,o){for(var c;c=n.next();)if(c=="*"&&n.eat("/"))if(t==1){o.tokenize=null;break}else return o.tokenize=De(t-1),o.tokenize(n,o);else if(c=="/"&&n.eat("*"))return o.tokenize=De(t+1),o.tokenize(n,o);return"comment"}}var Ln=ee({name:"scala",keywords:g("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:g("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:g("catch class enum do else finally for forSome if match switch try while"),defKeywords:g("class enum def object package trait type val var"),atoms:g("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=br,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var o=n.context;return o.type=="}"&&o.align&&t.eat(">")?(n.context=new dt(o.indented,o.column,o.type,o.info,null,o.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function mn(t){return function(n,o){for(var c=!1,l,p=!1;!n.eol();){if(!t&&!c&&n.match('"')){p=!0;break}if(t&&n.match('"""')){p=!0;break}l=n.next(),!c&&l=="$"&&n.match("{")&&n.skipTo("}"),c=!c&&l=="\\"&&!t}return(p||!t)&&(o.tokenize=null),"string"}}var wr=ee({name:"kotlin",keywords:g("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:g("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:g("catch class do else finally for if where try while enum"),defKeywords:g("class val var object interface fun"),atoms:g("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=mn(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1},indent:function(t,n,o,c){var l=o&&o.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&o=="")return t.indented;if(t.prevToken=="operator"&&o!="}"&&t.context.type!="}"||t.prevToken=="variable"&&l=="."||(t.prevToken=="}"||t.prevToken==")")&&l==".")return c*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(o||"").charAt(0)?0:c)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),zn=ee({name:"shader",keywords:g("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:g("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:g("for while do if else struct"),builtin:g("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:g("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":de}}),An=ee({name:"nesc",keywords:g(Le+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:ze,blockKeywords:g(Ae),atoms:g("null true false"),hooks:{"#":de}}),On=ee({name:"objectivec",keywords:g(Le+" "+pr),types:hr,builtin:g(mr),blockKeywords:g(Ae+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:g(He+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:g("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Qe,hooks:{"#":de,"*":Ge}}),Cn=ee({name:"objectivecpp",keywords:g(Le+" "+pr+" "+dr),types:hr,builtin:g(mr),blockKeywords:g(Ae+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:g(He+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:g("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Qe,hooks:{"#":de,"*":Ge,u:fe,U:fe,L:fe,R:fe,0:K,1:K,2:K,3:K,4:K,5:K,6:K,7:K,8:K,9:K,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&gr(t.current()))return"def"}},namespaceSeparator:"::"}),Rn=ee({name:"squirrel",keywords:g("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:ze,blockKeywords:g("case catch class else for foreach if switch try while"),defKeywords:g("function local class"),typeFirstDefinitions:!0,atoms:g("true false null"),hooks:{"#":de}}),We=null;function xr(t){return function(n,o){for(var c=!1,l,p=!1;!n.eol();){if(!c&&n.match('"')&&(t=="single"||n.match('""'))){p=!0;break}if(!c&&n.match("``")){We=xr(t),p=!0;break}l=n.next(),c=t=="single"&&!c&&l=="\\"}return p&&(o.tokenize=null),"string"}}var Pn=ee({name:"ceylon",keywords:g("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:g("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:g("class dynamic function interface module object package value"),builtin:g("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:g("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=xr(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!We||!t.match("`")?!1:(n.tokenize=We,We=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,o){if((o=="variable"||o=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function hn(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function vr(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function gn(t){return t.interpolationStack?t.interpolationStack.length:0}function ft(t,n,o,c){var l=!1;if(n.eat(t))if(n.eat(t))l=!0;else return"string";function p(x,N){for(var z=!1;!x.eol();){if(!c&&!z&&x.peek()=="$")return hn(N),N.tokenize=yn,"string";var L=x.next();if(L==t&&!z&&(!l||x.match(t+t))){N.tokenize=null;break}z=!c&&!z&&L=="\\"}return"string"}return o.tokenize=p,p(n,o)}function yn(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=kn,null}function kn(t,n){return t.eatWhile(/[\w_]/),n.tokenize=vr(n),"variable"}var jn=ee({name:"dart",keywords:g("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:g("try catch finally do else for if switch while"),builtin:g("void bool num int double dynamic var String Null Never"),atoms:g("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return ft("'",t,n,!1)},'"':function(t,n){return ft('"',t,n,!1)},r:function(t,n){var o=t.peek();return o=="'"||o=='"'?ft(t.next(),t,n,!0):!1},"}":function(t,n){return gn(n)>0?(n.tokenize=vr(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1},token:function(t,n,o){if(o=="variable"){var c=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(c.test(t.current()))return"type"}}}});function Je(t){var n=t.statementIndent,o=t.jsonld,c=t.json||o,l=t.typescript,p=t.wordCharacters||/[\w$\xa1-\uffff]/,x=(function(){function e(Y){return{type:Y,style:"keyword"}}var r=e("keyword a"),a=e("keyword b"),f=e("keyword c"),h=e("keyword d"),E=e("operator"),C={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:a,do:a,try:a,finally:a,return:h,break:h,continue:h,new:e("new"),delete:f,void:f,throw:f,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:E,typeof:E,instanceof:E,true:C,false:C,null:C,undefined:C,NaN:C,Infinity:C,this:e("this"),class:e("class"),super:e("atom"),yield:f,export:e("export"),import:e("import"),extends:f,await:f}})(),N=/[+\-*&%=<>!?|~^@]/,z=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function L(e){for(var r=!1,a,f=!1;(a=e.next())!=null;){if(!r){if(a=="/"&&!f)return;a=="["?f=!0:f&&a=="]"&&(f=!1)}r=!r&&a=="\\"}}var P,$;function M(e,r,a){return P=e,$=a,r}function R(e,r){var a=e.next();if(a=='"'||a=="'")return r.tokenize=ne(a),r.tokenize(e,r);if(a=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return M("number","number");if(a=="."&&e.match(".."))return M("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(a))return M(a);if(a=="="&&e.eat(">"))return M("=>","operator");if(a=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return M("number","number");if(/\d/.test(a))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),M("number","number");if(a=="/")return e.eat("*")?(r.tokenize=J,J(e,r)):e.eat("/")?(e.skipToEnd(),M("comment","comment")):fn(e,r,1)?(L(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),M("regexp","string.special")):(e.eat("="),M("operator","operator",e.current()));if(a=="`")return r.tokenize=G,G(e,r);if(a=="#"&&e.peek()=="!")return e.skipToEnd(),M("meta","meta");if(a=="#"&&e.eatWhile(p))return M("variable","property");if(a=="<"&&e.match("!--")||a=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),M("comment","comment");if(N.test(a))return(a!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(a=="!"||a=="=")&&e.eat("="):/[<>*+\-|&?]/.test(a)&&(e.eat(a),a==">"&&e.eat(a))),a=="?"&&e.eat(".")?M("."):M("operator","operator",e.current());if(p.test(a)){e.eatWhile(p);var f=e.current();if(r.lastType!="."){if(x.propertyIsEnumerable(f)){var h=x[f];return M(h.type,h.style,f)}if(f=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return M("async","keyword",f)}return M("variable","variable",f)}}function ne(e){return function(r,a){var f=!1,h;if(o&&r.peek()=="@"&&r.match(z))return a.tokenize=R,M("jsonld-keyword","meta");for(;(h=r.next())!=null&&!(h==e&&!f);)f=!f&&h=="\\";return f||(a.tokenize=R),M("string","string")}}function J(e,r){for(var a=!1,f;f=e.next();){if(f=="/"&&a){r.tokenize=R;break}a=f=="*"}return M("comment","comment")}function G(e,r){for(var a=!1,f;(f=e.next())!=null;){if(!a&&(f=="`"||f=="$"&&e.eat("{"))){r.tokenize=R;break}a=!a&&f=="\\"}return M("quasi","string.special",e.current())}var Q="([{}])";function m(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var a=e.string.indexOf("=>",e.start);if(!(a<0)){if(l){var f=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,a));f&&(a=f.index)}for(var h=0,E=!1,C=a-1;C>=0;--C){var Y=e.string.charAt(C),te=Q.indexOf(Y);if(te>=0&&te<3){if(!h){++C;break}if(--h==0){Y=="("&&(E=!0);break}}else if(te>=3&&te<6)++h;else if(p.test(Y))E=!0;else if(/["'\/`]/.test(Y))for(;;--C){if(C==0)return;var Ie=e.string.charAt(C-1);if(Ie==Y&&e.string.charAt(C-2)!="\\"){C--;break}}else if(E&&!h){++C;break}}E&&!h&&(r.fatArrowAt=C)}}var j={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function I(e,r,a,f,h,E){this.indented=e,this.column=r,this.type=a,this.prev=h,this.info=E,f!=null&&(this.align=f)}function V(e,r){for(var a=e.localVars;a;a=a.next)if(a.name==r)return!0;for(var f=e.context;f;f=f.prev)for(var a=f.vars;a;a=a.next)if(a.name==r)return!0}function B(e,r,a,f,h){var E=e.cc;for(s.state=e,s.stream=h,s.marked=null,s.cc=E,s.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var C=E.length?E.pop():c?D:T;if(C(a,f)){for(;E.length&&E[E.length-1].lex;)E.pop()();return s.marked?s.marked:a=="variable"&&V(e,f)?"variableName.local":r}}}var s={state:null,column:null,marked:null,cc:null};function b(){for(var e=arguments.length-1;e>=0;e--)s.cc.push(arguments[e])}function i(){return b.apply(null,arguments),!0}function y(e,r){for(var a=r;a;a=a.next)if(a.name==e)return!0;return!1}function u(e){var r=s.state;if(s.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var a=_(e,r.context);if(a!=null){r.context=a;return}}else if(!y(e,r.localVars)){r.localVars=new U(e,r.localVars);return}}t.globalVars&&!y(e,r.globalVars)&&(r.globalVars=new U(e,r.globalVars))}function _(e,r){if(r)if(r.block){var a=_(e,r.prev);return a?a==r.prev?r:new A(a,r.vars,!0):null}else return y(e,r.vars)?r:new A(r.prev,new U(e,r.vars),!1);else return null}function k(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function A(e,r,a){this.prev=e,this.vars=r,this.block=a}function U(e,r){this.name=e,this.next=r}var me=new U("this",new U("arguments",null));function Z(){s.state.context=new A(s.state.context,s.state.localVars,!1),s.state.localVars=me}function se(){s.state.context=new A(s.state.context,s.state.localVars,!0),s.state.localVars=null}Z.lex=se.lex=!0;function q(){s.state.localVars=s.state.context.vars,s.state.context=s.state.context.prev}q.lex=!0;function w(e,r){var a=function(){var f=s.state,h=f.indented;if(f.lexical.type=="stat")h=f.lexical.indented;else for(var E=f.lexical;E&&E.type==")"&&E.align;E=E.prev)h=E.indented;f.lexical=new I(h,s.stream.column(),e,null,f.lexical,r)};return a.lex=!0,a}function v(){var e=s.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}v.lex=!0;function d(e){function r(a){return a==e?i():e==";"||a=="}"||a==")"||a=="]"?b():i(r)}return r}function T(e,r){return e=="var"?i(w("vardef",r),rt,d(";"),v):e=="keyword a"?i(w("form"),Xe,T,v):e=="keyword b"?i(w("form"),T,v):e=="keyword d"?s.stream.match(/^\s*$/,!1)?i():i(w("stat"),ke,d(";"),v):e=="debugger"?i(d(";")):e=="{"?i(w("}"),se,Pe,v,q):e==";"?i():e=="if"?(s.state.lexical.info=="else"&&s.state.cc[s.state.cc.length-1]==v&&s.state.cc.pop()(),i(w("form"),Xe,T,v,St)):e=="function"?i(ue):e=="for"?i(w("form"),se,_t,T,q,v):e=="class"||l&&r=="interface"?(s.marked="keyword",i(w("form",e=="class"?e:r),Nt,v)):e=="variable"?l&&r=="declare"?(s.marked="keyword",i(T)):l&&(r=="module"||r=="enum"||r=="type")&&s.stream.match(/^\s*\w/,!1)?(s.marked="keyword",r=="enum"?i(Mt):r=="type"?i(Tt,d("operator"),O,d(";")):i(w("form"),re,d("{"),w("}"),Pe,v,v)):l&&r=="namespace"?(s.marked="keyword",i(w("form"),D,T,v)):l&&r=="abstract"?(s.marked="keyword",i(T)):i(w("stat"),qr):e=="switch"?i(w("form"),Xe,d("{"),w("}","switch"),se,Pe,v,v,q):e=="case"?i(D,d(":")):e=="default"?i(d(":")):e=="catch"?i(w("form"),Z,F,T,v,q):e=="export"?i(w("stat"),on,v):e=="import"?i(w("stat"),an,v):e=="async"?i(T):r=="@"?i(D,T):b(w("stat"),D,d(";"),v)}function F(e){if(e=="(")return i(ye,d(")"))}function D(e,r){return kt(e,r,!1)}function X(e,r){return kt(e,r,!0)}function Xe(e){return e!="("?b():i(w(")"),ke,d(")"),v)}function kt(e,r,a){if(s.state.fatArrowAt==s.stream.start){var f=a?wt:bt;if(e=="(")return i(Z,w(")"),W(ye,")"),v,d("=>"),f,q);if(e=="variable")return b(Z,re,d("=>"),f,q)}var h=a?be:he;return j.hasOwnProperty(e)?i(h):e=="function"?i(ue,h):e=="class"||l&&r=="interface"?(s.marked="keyword",i(w("form"),nn,v)):e=="keyword c"||e=="async"?i(a?X:D):e=="("?i(w(")"),ke,d(")"),v,h):e=="operator"||e=="spread"?i(a?X:D):e=="["?i(w("]"),sn,v,h):e=="{"?Te(Re,"}",null,h):e=="quasi"?b(Ce,h):e=="new"?i(Br(a)):i()}function ke(e){return e.match(/[;\}\)\],]/)?b():b(D)}function he(e,r){return e==","?i(ke):be(e,r,!1)}function be(e,r,a){var f=a==!1?he:be,h=a==!1?D:X;if(e=="=>")return i(Z,a?wt:bt,q);if(e=="operator")return/\+\+|--/.test(r)||l&&r=="!"?i(f):l&&r=="<"&&s.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(w(">"),W(O,">"),v,f):r=="?"?i(D,d(":"),h):i(h);if(e=="quasi")return b(Ce,f);if(e!=";"){if(e=="(")return Te(X,")","call",f);if(e==".")return i(Wr,f);if(e=="[")return i(w("]"),ke,d("]"),v,f);if(l&&r=="as")return s.marked="keyword",i(O,f);if(e=="regexp")return s.state.lastType=s.marked="operator",s.stream.backUp(s.stream.pos-s.stream.start-1),i(h)}}function Ce(e,r){return e!="quasi"?b():r.slice(r.length-2)!="${"?i(Ce):i(ke,Vr)}function Vr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=G,i(Ce)}function bt(e){return m(s.stream,s.state),b(e=="{"?T:D)}function wt(e){return m(s.stream,s.state),b(e=="{"?T:X)}function Br(e){return function(r){return r=="."?i(e?Ur:$r):r=="variable"&&l?i(Xr,e?be:he):b(e?X:D)}}function $r(e,r){if(r=="target")return s.marked="keyword",i(he)}function Ur(e,r){if(r=="target")return s.marked="keyword",i(be)}function qr(e){return e==":"?i(v,T):b(he,d(";"),v)}function Wr(e){if(e=="variable")return s.marked="property",i()}function Re(e,r){if(e=="async")return s.marked="property",i(Re);if(e=="variable"||s.style=="keyword"){if(s.marked="property",r=="get"||r=="set")return i(Hr);var a;return l&&s.state.fatArrowAt==s.stream.start&&(a=s.stream.match(/^\s*:\s*/,!1))&&(s.state.fatArrowAt=s.stream.pos+a[0].length),i(ge)}else{if(e=="number"||e=="string")return s.marked=o?"property":s.style+" property",i(ge);if(e=="jsonld-keyword")return i(ge);if(l&&k(r))return s.marked="keyword",i(Re);if(e=="[")return i(D,we,d("]"),ge);if(e=="spread")return i(X,ge);if(r=="*")return s.marked="keyword",i(Re);if(e==":")return b(ge)}}function Hr(e){return e!="variable"?b(ge):(s.marked="property",i(ue))}function ge(e){if(e==":")return i(X);if(e=="(")return b(ue)}function W(e,r,a){function f(h,E){if(a?a.indexOf(h)>-1:h==","){var C=s.state.lexical;return C.info=="call"&&(C.pos=(C.pos||0)+1),i(function(Y,te){return Y==r||te==r?b():b(e)},f)}return h==r||E==r?i():a&&a.indexOf(";")>-1?b(e):i(d(r))}return function(h,E){return h==r||E==r?i():b(e,f)}}function Te(e,r,a){for(var f=3;f<arguments.length;f++)s.cc.push(arguments[f]);return i(w(r,a),W(e,r),v)}function Pe(e){return e=="}"?i():b(T,Pe)}function we(e,r){if(l){if(e==":")return i(O);if(r=="?")return i(we)}}function Gr(e,r){if(l&&(e==":"||r=="in"))return i(O)}function xt(e){if(l&&e==":")return s.stream.match(/^\s*\w+\s+is\b/,!1)?i(D,Qr,O):i(O)}function Qr(e,r){if(r=="is")return s.marked="keyword",i()}function O(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return s.marked="keyword",i(r=="typeof"?X:O);if(e=="variable"||r=="void")return s.marked="type",i(oe);if(r=="|"||r=="&")return i(O);if(e=="string"||e=="number"||e=="atom")return i(oe);if(e=="[")return i(w("]"),W(O,"]",","),v,oe);if(e=="{")return i(w("}"),Ye,v,oe);if(e=="(")return i(W(tt,")"),Jr,oe);if(e=="<")return i(W(O,">"),O);if(e=="quasi")return b(et,oe)}function Jr(e){if(e=="=>")return i(O)}function Ye(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Ye):b(Ne,Ye)}function Ne(e,r){if(e=="variable"||s.style=="keyword")return s.marked="property",i(Ne);if(r=="?"||e=="number"||e=="string")return i(Ne);if(e==":")return i(O);if(e=="[")return i(d("variable"),Gr,d("]"),Ne);if(e=="(")return b(ve,Ne);if(!e.match(/[;\}\)\],]/))return i()}function et(e,r){return e!="quasi"?b():r.slice(r.length-2)!="${"?i(et):i(O,Zr)}function Zr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=G,i(et)}function tt(e,r){return e=="variable"&&s.stream.match(/^\s*[?:]/,!1)||r=="?"?i(tt):e==":"?i(O):e=="spread"?i(tt):b(O)}function oe(e,r){if(r=="<")return i(w(">"),W(O,">"),v,oe);if(r=="|"||e=="."||r=="&")return i(O);if(e=="[")return i(O,d("]"),oe);if(r=="extends"||r=="implements")return s.marked="keyword",i(O);if(r=="?")return i(O,d(":"),O)}function Xr(e,r){if(r=="<")return i(w(">"),W(O,">"),v,oe)}function je(){return b(O,Yr)}function Yr(e,r){if(r=="=")return i(O)}function rt(e,r){return r=="enum"?(s.marked="keyword",i(Mt)):b(re,we,ce,tn)}function re(e,r){if(l&&k(r))return s.marked="keyword",i(re);if(e=="variable")return u(r),i();if(e=="spread")return i(re);if(e=="[")return Te(en,"]");if(e=="{")return Te(vt,"}")}function vt(e,r){return e=="variable"&&!s.stream.match(/^\s*:/,!1)?(u(r),i(ce)):(e=="variable"&&(s.marked="property"),e=="spread"?i(re):e=="}"?b():e=="["?i(D,d("]"),d(":"),vt):i(d(":"),re,ce))}function en(){return b(re,ce)}function ce(e,r){if(r=="=")return i(X)}function tn(e){if(e==",")return i(rt)}function St(e,r){if(e=="keyword b"&&r=="else")return i(w("form","else"),T,v)}function _t(e,r){if(r=="await")return i(_t);if(e=="(")return i(w(")"),rn,v)}function rn(e){return e=="var"?i(rt,xe):e=="variable"?i(xe):b(xe)}function xe(e,r){return e==")"?i():e==";"?i(xe):r=="in"||r=="of"?(s.marked="keyword",i(D,xe)):b(D,xe)}function ue(e,r){if(r=="*")return s.marked="keyword",i(ue);if(e=="variable")return u(r),i(ue);if(e=="(")return i(Z,w(")"),W(ye,")"),v,xt,T,q);if(l&&r=="<")return i(w(">"),W(je,">"),v,ue)}function ve(e,r){if(r=="*")return s.marked="keyword",i(ve);if(e=="variable")return u(r),i(ve);if(e=="(")return i(Z,w(")"),W(ye,")"),v,xt,q);if(l&&r=="<")return i(w(">"),W(je,">"),v,ve)}function Tt(e,r){if(e=="keyword"||e=="variable")return s.marked="type",i(Tt);if(r=="<")return i(w(">"),W(je,">"),v)}function ye(e,r){return r=="@"&&i(D,ye),e=="spread"?i(ye):l&&k(r)?(s.marked="keyword",i(ye)):l&&e=="this"?i(we,ce):b(re,we,ce)}function nn(e,r){return e=="variable"?Nt(e,r):Fe(e,r)}function Nt(e,r){if(e=="variable")return u(r),i(Fe)}function Fe(e,r){if(r=="<")return i(w(">"),W(je,">"),v,Fe);if(r=="extends"||r=="implements"||l&&e==",")return r=="implements"&&(s.marked="keyword"),i(l?O:D,Fe);if(e=="{")return i(w("}"),ae,v)}function ae(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||l&&k(r))&&s.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return s.marked="keyword",i(ae);if(e=="variable"||s.style=="keyword")return s.marked="property",i(Ke,ae);if(e=="number"||e=="string")return i(Ke,ae);if(e=="[")return i(D,we,d("]"),Ke,ae);if(r=="*")return s.marked="keyword",i(ae);if(l&&e=="(")return b(ve,ae);if(e==";"||e==",")return i(ae);if(e=="}")return i();if(r=="@")return i(D,ae)}function Ke(e,r){if(r=="!"||r=="?")return i(Ke);if(e==":")return i(O,ce);if(r=="=")return i(X);var a=s.state.lexical.prev,f=a&&a.info=="interface";return b(f?ve:ue)}function on(e,r){return r=="*"?(s.marked="keyword",i(nt,d(";"))):r=="default"?(s.marked="keyword",i(D,d(";"))):e=="{"?i(W(It,"}"),nt,d(";")):b(T)}function It(e,r){if(r=="as")return s.marked="keyword",i(d("variable"));if(e=="variable")return b(X,It)}function an(e){return e=="string"?i():e=="("?b(D):e=="."?b(he):b(Ve,Et,nt)}function Ve(e,r){return e=="{"?Te(Ve,"}"):(e=="variable"&&u(r),r=="*"&&(s.marked="keyword"),i(ln))}function Et(e){if(e==",")return i(Ve,Et)}function ln(e,r){if(r=="as")return s.marked="keyword",i(Ve)}function nt(e,r){if(r=="from")return s.marked="keyword",i(D)}function sn(e){return e=="]"?i():b(W(X,"]"))}function Mt(){return b(w("form"),re,d("{"),w("}"),W(cn,"}"),v,v)}function cn(){return b(re,ce)}function un(e,r){return e.lastType=="operator"||e.lastType==","||N.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function fn(e,r,a){return r.tokenize==R&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(a||0)))}return{name:t.name,startState:function(e){var r={tokenize:R,lastType:"sof",cc:[],lexical:new I(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new A(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),m(e,r)),r.tokenize!=J&&e.eatSpace())return null;var a=r.tokenize(e,r);return P=="comment"?a:(r.lastType=P=="operator"&&($=="++"||$=="--")?"incdec":P,B(r,a,P,$,e))},indent:function(e,r,a){if(e.tokenize==J||e.tokenize==G)return null;if(e.tokenize!=R)return 0;var f=r&&r.charAt(0),h=e.lexical,E;if(!/^\s*else\b/.test(r))for(var C=e.cc.length-1;C>=0;--C){var Y=e.cc[C];if(Y==v)h=h.prev;else if(Y!=St&&Y!=q)break}for(;(h.type=="stat"||h.type=="form")&&(f=="}"||(E=e.cc[e.cc.length-1])&&(E==he||E==be)&&!/^[,\.=+\-*:?[\(]/.test(r));)h=h.prev;n&&h.type==")"&&h.prev.type=="stat"&&(h=h.prev);var te=h.type,Ie=f==te;return te=="vardef"?h.indented+(e.lastType=="operator"||e.lastType==","?h.info.length+1:0):te=="form"&&f=="{"?h.indented:te=="form"?h.indented+a.unit:te=="stat"?h.indented+(un(e,r)?n||a.unit:0):h.info=="switch"&&!Ie&&t.doubleIndentSwitch!=!1?h.indented+(/^(?:case|default)\b/.test(r)?a.unit:2*a.unit):h.align?h.column+(Ie?0:1):h.indented+(Ie?0:a.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:c?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var Kn=Je({name:"javascript"}),Vn=Je({name:"json",json:!0}),Bn=Je({name:"json",jsonld:!0}),Sr=Je({name:"typescript",typescript:!0});var pt=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g,Oe=new RegExp(pt.source.replace("[{}]","[{}()[\\]]"),"g");function _r(t,n){return n?wn(t):bn(t)}function bn(t){for(let n of["solve","main"]){let o=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!o)continue;let c=o.index+o[0].length;pt.lastIndex=c;let l=1,p=-1,x;for(;l&&(x=pt.exec(t));)x[0]==="{"?l++:x[0]==="}"&&!--l&&(p=x.index);if(!(p<0))return Tr(t,c,p)}return-1}function wn(t){for(let n of["solve","main"]){let o=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!o)continue;let c=o.index+o[0].length,l=c;for(let p of t.slice(c+1).split(`
`)){if(p.trim()&&p.length-p.trimStart().length<=o[1].length)break;l+=p.length+1}return Tr(t,c,Math.min(l,t.length))}return-1}function Tr(t,n,o){let c=n,l=-1,p=-1,x=t.slice(n,o).split(`
`);for(let N=0;N<x.length;N++){let z=x[N],L=c+z.length;(N&&N<x.length-1||N&&z.trim())&&(z.trim()?/^\s*(return\b|pass\s*$)/.test(z)||(l=c+z.trimEnd().length):z&&p<0&&(p=L)),c=L+1}return p>=0?p:l>=0?l:n}var Nr=H.domEventHandlers({beforeinput(t,n){if(t.inputType!=="insertText"||!t.data||t.isComposing||n.composing||!t.cancelable||n.state.readOnly)return!1;t.preventDefault();let{from:o,to:c}=n.state.selection.main,l=()=>n.state.update(n.state.replaceSelection(t.data),{userEvent:"input.type",scrollIntoView:!0});return n.state.facet(H.inputHandler).some(p=>p(n,o,c,t.data,l))||n.dispatch(l()),!0}});function xn(t,n){let o=[];Oe.lastIndex=0;for(let l;(l=Oe.exec(t))&&l.index<n;)l[0]==="{"||l[0]==="("||l[0]==="["?o.push(l):(l[0]==="}"||l[0]===")"||l[0]==="]")&&o.pop();let c=o.at(-1);return{at:c?c.index:-1,loose:!!(c&&c[0]!=="{")}}function vn(t){let n=0;Oe.lastIndex=0;for(let o;o=Oe.exec(t);)if(o[0]==="{")n++;else if(o[0]==="}"&&--n<0)return!1;return!n}var Ir=it.high(H.inputHandler.of((t,n,o,c)=>{if(c!=="}"||n!==o||t.state.selection.ranges.length>1)return!1;let{doc:l}=t.state,p=l.lineAt(n);if(p.text.trim()||p.number===l.lines)return!1;let x=l.line(p.number+1),N=x.text.search(/\S/);return x.text[N]!=="}"||!vn(l.toString())?!1:(t.dispatch({changes:{from:p.from,to:x.from},selection:{anchor:p.from+N+1},scrollIntoView:!0,userEvent:"input.type"}),!0)})),Sn=/^\s*(case\b|default\s*:|public\s*:|private\s*:|protected\s*:)/,Er=Vt.of((t,n)=>{let{doc:o}=t.state,c=o.lineAt(n),l=/^\s*\}/.test(t.textAfterPos(n));if(!l){let L=t.lineAt(n,-1),P=L.from<n?L.text.slice(0,n-L.from):"";for(let $=c.number-1;!P.trim()&&$>0;$--)P=o.line($).text;if(!/[;}]\s*(\/\/.*)?$/.test(P))return}let p=o.toString(),{at:x,loose:N}=xn(p,n);if(x<0||N)return;let z=o.lineAt(x);if(l)return t.lineIndent(z.from);for(let L=z.number+1;L<=o.lines&&o.line(L).from<n;L++){let P=o.line(L);if(P.text.trim())return Sn.test(P.text)||/^\s*[#}]/.test(P.text)?void 0:t.lineIndent(P.from)}}),mt=new WeakMap,Mr=t=>it.high(H.inputHandler.of((n,o,c,l)=>{let p=mt.get(n);if(mt.delete(n),o!==c||l.length!==1||n.state.selection.ranges.length>1)return!1;let x=p?.at===o?p.count:0;if(l===" ")return mt.set(n,{at:o+1,count:x+1}),!1;let N=n.state.doc.lineAt(o),z=o-N.from,L=$t(n.state);if(!x||x===z||x%L||/\S/.test(N.text.slice(0,z))||N.text.slice(0,z).includes("	"))return!1;let P=t?Math.max(x,z-x):x;return n.dispatch({changes:{from:N.from,to:o,insert:" ".repeat(P)+l},selection:{anchor:N.from+P+1},scrollIntoView:!0,userEvent:"input.type"}),!0}));var Dr=/Mac/.test(navigator.platform),Lr=1e3,ht=!1,zr=new WeakMap;function gt(t,n=!0){or(t),zr.get(t)?.(n)}function ie(t,n={},...o){let c=document.createElement(t);for(let[l,p]of Object.entries(n))l in c?c[l]=p:c.setAttribute(l,p);return c.append(...o),c}function _n(t){let n=Ue(t.state),o=(m,j,I)=>ie("input",{type:"text",placeholder:m,"aria-label":m,value:j,spellcheck:!1,autocomplete:"off",...I?{"main-field":"true"}:{}}),c=o("Find",n.search,!0),l=o("Replace with",n.replace),p=ie("output",{className:"cm-find-count","aria-live":"polite"}),x=(m,j,I)=>{let V=ie("button",{type:"button",title:j,"aria-label":j,"aria-pressed":String(I),className:"cm-find-flag"},m);return V.onclick=()=>{V.setAttribute("aria-pressed",String(V.getAttribute("aria-pressed")!=="true")),M()},V},N=x("Aa","Match case",n.caseSensitive),z=x("ab","Whole word",n.wholeWord),L=x(".*","Regular expression",n.regexp),P=m=>m.getAttribute("aria-pressed")==="true",$=(m,j,I)=>{let V=ie("button",{type:"button",title:j,"aria-label":j},m);return V.onclick=()=>{I(t),R()},V};function M(){let m=new rr({search:c.value,replace:l.value,caseSensitive:P(N),wholeWord:P(z),regexp:P(L)});m.eq(Ue(t.state))||t.dispatch({effects:at.of(m)}),R()}function R(){let m=Ue(t.state);if(Q.classList.remove("cm-find-none"),!m.search)return p.textContent="",0;if(!m.valid)return p.textContent="Bad pattern",Q.classList.add("cm-find-none"),0;let{from:j,to:I}=t.state.selection.main,V=m.getCursor(t.state),B=0,s=0;for(let b=V.next();!b.done&&B<Lr;b=V.next())B++,b.value.from===j&&b.value.to===I&&(s=B);return p.textContent=B?(s?s+" of ":"")+B+(B===Lr?"+":"")+(s?"":B===1?" match":" matches"):"No matches",Q.classList.toggle("cm-find-none",!B),B}let ne=ie("button",{type:"button",className:"cm-find-more",title:Dr?"Replace (\u2318\u2325F)":"Replace (Ctrl+H)","aria-label":"Show replace"},"\u203A"),J=ie("div",{className:"cm-find-row cm-find-second"},ie("span",{className:"cm-find-field"},l),$("Replace","Replace this match",ct),$("Replace all","Replace every match",m=>{let j=R();j&&ir(m)&&m.dom.dispatchEvent(new CustomEvent("verd:replaced",{bubbles:!0,detail:{total:j,text:l.value}}))}));function G(m,j){ht=m,J.hidden=!m,ne.setAttribute("aria-expanded",String(m)),j&&(m?l:c).focus()}ne.onclick=()=>G(J.hidden,!0);let Q=ie("div",{className:"cm-find",role:"search","aria-label":"Find and replace"},ie("div",{className:"cm-find-row"},ne,ie("span",{className:"cm-find-field"},c,N,z,L),p,$("\u2191","Previous match (Shift+Enter)",st),$("\u2193","Next match (Enter)",lt),$("\u2715","Close (Esc)",m=>{Se(m),m.focus()})),J);return G(ht),zr.set(t,m=>G(!0,m)),c.oninput=l.oninput=M,Q.onkeydown=m=>{if(Dr?m.metaKey&&m.altKey&&m.code==="KeyF":m.ctrlKey&&m.key.toLowerCase()==="h")return m.preventDefault(),m.stopPropagation(),G(!0,!0);m.key==="Escape"?(m.preventDefault(),m.stopPropagation(),Se(t),t.focus()):m.key==="Tab"&&!m.shiftKey&&m.target===c&&ht?(m.preventDefault(),l.focus(),l.select()):m.key==="Enter"&&!m.ctrlKey&&!m.metaKey&&m.target.tagName==="INPUT"&&(m.preventDefault(),(m.target===l?ct:m.shiftKey?st:lt)(t),R())},{dom:Q,top:!0,mount(){c.select(),R()},update(m){(m.docChanged||m.selectionSet)&&R();for(let j of m.transactions)for(let I of j.effects)I.is(at)&&I.value.search!==c.value&&(c.value=I.value.search,R())}}}var Ar=tr({top:!0,createPanel:_n});var Or=Lt.define(),yt=class extends At{constructor(n,o,c){super(),this.severity=n,this.text=o,this.old=c}eq(n){return n.old===this.old&&n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+(this.old?"old":this.severity),n.setAttribute("role","note"),n.textContent=this.text,n}},Ze=class extends Pt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},Tn={error:new Ze("error"),warning:new Ze("warning")},Nn=Dt.define({create:()=>[],update(t,n){for(let o of n.effects)if(o.is(Or))return o.value;return!n.docChanged||!t.length?t:t.map(o=>{let c=n.startState.doc.lineAt(o.from),l=o.old||!!n.changes.touchesRange(c.from,c.to);return{...o,old:l,from:n.newDoc.lineAt(n.changes.mapPos(o.from,-1)).from}}).filter(o=>!o.old||n.newDoc.lineAt(o.from).length)},provide:t=>[H.decorations.compute([t],n=>{let o=[];for(let c of n.field(t)){let l=n.doc.lineAt(c.from);c.old||o.push($e.line({class:"cm-diag-line cm-diag-"+c.severity}).range(l.from)),o.push($e.widget({widget:new yt(c.severity,c.message,c.old),block:!0,side:1}).range(l.to))}return $e.set(o,!0)}),jt.compute([t],n=>zt.of(n.field(t).filter(o=>!o.old).map(o=>Tn[o.severity].range(o.from)),!0))]}),Cr=Nn;function Rr(t,n){let o=new Map;for(let l of n){if(!(l.line>=1)||l.line>t.doc.lines)continue;let p=l.severity==="warning"?"warning":"error",x=o.get(l.line);x?.message.split(`
`).includes(String(l.message))||(x?(x.message.length<600&&(x.message+=`
`+l.message),p==="error"&&(x.severity=p)):o.set(l.line,{from:t.doc.line(l.line).from,severity:p,message:String(l.message),column:l.column}))}let c=[...o.values()].sort((l,p)=>l.from-p.from);return{effect:Or.of(c),first:c.find(l=>l.severity==="error")||c[0]}}var Pr=new Set(["c","cpp","cc","cxx","h","hpp","java","cs","js","ts","kt","rs","go"]),_e=()=>import("./cm-cpp-B5LF5LBE.js"),jr={c:_e,cpp:_e,cc:_e,cxx:_e,h:_e,hpp:_e,py:()=>import("./cm-python-2LRXFBYA.js"),java:()=>import("./cm-java-WCCP2WQB.js"),rs:()=>import("./cm-rust-35DFBMG6.js"),go:()=>import("./cm-go-EQQZ7DAU.js"),js:()=>import("./cm-javascript-4QZKJVJL.js")},Fr={c:yr,cs:kr,kt:wr,ts:Sr},pe=(t,n,o)=>({tag:t,color:"var(--syn-"+n+")",...o}),In=qt.define([pe([S.keyword,S.modifier,S.controlKeyword,S.definitionKeyword,S.moduleKeyword,S.operatorKeyword,S.self],"kw"),pe([S.typeName,S.className,S.namespace,S.standard(S.typeName)],"type"),pe([S.function(S.variableName),S.function(S.propertyName),S.function(S.definition(S.variableName)),S.macroName,S.standard(S.variableName)],"fn"),pe([S.string,S.character,S.special(S.string),S.regexp,S.escape],"str"),pe([S.number,S.bool,S.null,S.atom],"num"),pe([S.meta,S.processingInstruction,S.annotation],"meta"),pe(S.comment,"com",{fontStyle:"var(--comment-style,italic)"}),pe([S.operator,S.definitionOperator,S.compareOperator,S.arithmeticOperator,S.logicOperator,S.updateOperator],"op"),{tag:[S.punctuation,S.separator,S.bracket],color:"var(--quiet)"},{tag:[S.variableName,S.propertyName],color:"var(--ink)"}]);function Kr({wrap:t,relative:n,brackets:o=!0,indent:c="4"}){let l=c==="tab";return[Ft(n?{formatNumber:(p,x)=>{if(p>x.doc.lines)return String(p);let N=x.doc.lineAt(x.selection.main.head).number;return String(p===N?p:Math.abs(p-N))}}:{}),t?H.lineWrapping:[],o?[lr(),Ir]:[],Bt.of(l?"	":" ".repeat(Number(c))),Be.tabSize.of(l?4:Number(c))]}var En=H.editorAttributes.compute(["selection"],t=>t.selection.ranges.some(n=>!n.empty)?{class:"cm-selecting"}:{});function hi(t,{source:n,path:o,onChange:c,onSave:l,onPosition:p,onRun:x,onReview:N,onQuit:z,onMap:L,onMode:P,look:$={},line:M=1,left:R}){let ne=new Ee,J=new Ee,G=new Ee,Q=new Ee,m=o.split(".").pop(),j=()=>Fr[m]?Gt.define(Fr[m]):[],I=n.replace(/\r\n?/g,`
`),V=[J.of([]),G.of([]),ne.of(Kr($)),Ar,Kt(),Rt(),Nr,Mr(Pr.has(m)),Pr.has(m)?Er:[],Qt({minDepth:5e3}),Ct(),En,er({minSelectionLength:2}),Ht(),Ut(),Q.of(jr[m]?[]:j()),Wt(In),Cr,Ot.of([{key:"Escape",run:Se},...sr,...Xt,...Zt,...ar,Yt,{key:"Mod-h",mac:"Mod-Alt-f",run:d=>(gt(d),!0)}]),H.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),H.updateListener.of(d=>{if(d.docChanged&&c(d.state.doc),d.docChanged||d.selectionSet){y(d.state);let T=d.view.scrollDOM,{head:F}=d.state.selection.main;T.scrollLeft&&(F-d.state.doc.lineAt(F).from+8)*d.view.defaultCharacterWidth<T.clientWidth-60&&requestAnimationFrame(()=>T.scrollLeft=0)}})],B=R?.state.doc===I,s=B?Be.fromJSON(R.state,{extensions:V},{history:ot}):Be.create({doc:I,extensions:V}),{anchor:b,head:i}=s.selection.main;(s.selection.ranges.length>1||b!==i)&&(s=s.update({selection:{anchor:i>b?i-1:i}}).state);function y(d){if(!p)return;let T=d.selection.main.head,F=d.doc.lineAt(T);p(F.number,T-F.from+1)}let u=new H({parent:t,state:s}),_=!1;jr[m]?.().then(({grammar:d})=>{_||u.dispatch({effects:Q.reconfigure(d())})},()=>{_||u.dispatch({effects:Q.reconfigure(j())})});let k=M>1&&M<=s.doc.lines?s.doc.line(M).to:_r(I,m==="py");B&&!(M>1)?requestAnimationFrame(()=>{_||(u.scrollDOM.scrollTop=R.top)}):k>=0&&u.dispatch({selection:{anchor:k},effects:H.scrollIntoView(k,{y:"center"})}),y(u.state);let A=B&&R.steps||[],U=0,me=new ResizeObserver(([d])=>{let T=U,F=u.scrollDOM;if(U=d.contentRect.height,_||!T||U>=T-20)return;let D=u.lineBlockAt(u.state.selection.main.head);D.top>=F.scrollTop&&D.top<F.scrollTop+T&&D.bottom>F.scrollTop+U-16&&u.dispatch({effects:H.scrollIntoView(u.state.selection.main.head,{y:"end",yMargin:24})})});me.observe(u.scrollDOM),u.contentDOM.addEventListener("blur",()=>setTimeout(()=>{!_&&document.hasFocus()&&[document.body,u.scrollDOM].includes(document.activeElement)&&u.scrollDOM.matches(":hover")&&u.focus()}));let Z=0,se=0,q,w,v=[];return{doc:()=>u.state.doc,focus:()=>u.focus(),look(d){u.dispatch({effects:ne.reconfigure(Kr(d))}),u.requestMeasure()},undo(){Jt(u)},leave:()=>({state:u.state.toJSON({history:ot}),top:u.scrollDOM.scrollTop,steps:A,vim:w?w.remember(u):R?.vim}),type(d){u.dispatch(u.state.replaceSelection(d),{userEvent:"input.type",scrollIntoView:!0})},find(){nr(u.state)?(Se(u),u.focus()):gt(u,!1)},diagnostics(d){let{effect:T,first:F}=Rr(u.state,d||[]);u.dispatch({effects:F?[T,H.scrollIntoView(F.from,{y:"center"})]:T})},goto(d,T=1){if(!(d>=1)||d>u.state.doc.lines)return;let F=u.state.doc.line(d),D=Math.min(F.to,F.from+Math.max(0,T-1));u.dispatch({selection:{anchor:D},effects:H.scrollIntoView(D,{y:"center"})}),u.focus()},remap(d){v=d,w?.remap(v)},async vim(d){let T=++Z,F=d&&await import("./cm-vim-ELSBJBR3.js");T===Z&&(w=F,w?.remap?.(v),u.dispatch({effects:J.reconfigure(w?w.bindings(u,{save:l,run:x,submit:N,quit:z,map:L},A):[])}),w&&(R?.vim&&w.recall(u,B?R.vim:{registers:R.vim.registers}),w.watch(u,P||(()=>{}))))},async intelligence(d){let T=++se;if(q?.disconnect(),q=void 0,u.dispatch({effects:G.reconfigure([])}),!["manual","auto"].includes(d.mode))return;let{connect:F}=await import("./cm-intelligence-ZMAFINVV.js");T===se&&(q=F(u,d),u.dispatch({effects:G.reconfigure(q.extensions)}))},command(d){return q?.command(d)},destroy(){_=!0,me.disconnect(),++Z,++se,q?.disconnect(),u.destroy()}}}export{hi as createView};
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
