import{e as ar,f as lr}from"./cm-chunk-SGR2ANLZ.js";import{A as lt,B as st,C as nr,D as ir,E as ve,F as or,b as Gt,c as it,d as Qt,h as Jt,q as Zt,r as Xt,t as Yt,u as er,v as tr,w as ot,x as $e,y as rr,z as at}from"./cm-chunk-WCNTZADA.js";import{Aa as Ht,D as q,E as At,G as Ot,I as Ct,Q as Rt,R as Pt,S as jt,T as Ft,aa as S,ia as Kt,ja as Vt,k as Dt,ka as Bt,l as nt,m as Ie,o as Mt,r as Ve,sa as $t,u as Lt,wa as Ut,xa as qt,y as zt,ya as Wt,z as Be}from"./cm-chunk-AEF44JBX.js";function ft(t,n,o,c,l,d){this.indented=t,this.column=n,this.type=o,this.info=c,this.align=l,this.prev=d}function Ue(t,n,o,c){var l=t.indented;return t.context&&t.context.type=="statement"&&o!="statement"&&(l=t.context.indented),t.context=new ft(l,n,o,c,null,t.context)}function Ee(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function sr(t,n,o){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,o))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function ct(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function ee(t){var n=t.statementIndentUnit,o=t.dontAlignCalls,c=t.keywords||{},l=t.types||{},d=t.builtin||{},v=t.blockKeywords||{},I=t.defKeywords||{},O=t.atoms||{},M=t.hooks||{},j=t.multiLineStrings,B=t.indentStatements!==!1,E=t.indentSwitch!==!1,A=t.namespaceSeparator,ne=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,Z=t.numberStart||/[\d\.]/,W=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,J=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,p=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,R=t.isReservedIdentifier||!1,T,K;function V(g,w){var _=g.next();if(M[_]){var k=M[_](g,w);if(k!==!1)return k}if(_=='"'||_=="'")return w.tokenize=s(_),w.tokenize(g,w);if(Z.test(_)){if(g.backUp(1),g.match(W))return"number";g.next()}if(ne.test(_))return T=_,null;if(_=="/"){if(g.eat("*"))return w.tokenize=b,b(g,w);if(g.eat("/"))return g.skipToEnd(),"comment"}if(J.test(_)){for(;!g.match(/^\/[\/*]/,!1)&&g.eat(J););return"operator"}if(g.eatWhile(p),A)for(;g.match(A);)g.eatWhile(p);var D=g.current();return le(c,D)?(le(v,D)&&(T="newstatement"),le(I,D)&&(K=!0),"keyword"):le(l,D)?"type":le(d,D)||R&&R(D)?(le(v,D)&&(T="newstatement"),"builtin"):le(O,D)?"atom":"variable"}function s(g){return function(w,_){for(var k=!1,D,$=!1;(D=w.next())!=null;){if(D==g&&!k){$=!0;break}k=!k&&D=="\\"}return($||!(k||j))&&(_.tokenize=null),"string"}}function b(g,w){for(var _=!1,k;k=g.next();){if(k=="/"&&_){w.tokenize=null;break}_=k=="*"}return"comment"}function i(g,w){t.typeFirstDefinitions&&g.eol()&&ct(w.context)&&(w.typeAtEndOfLine=sr(g,w,g.pos))}return{name:t.name,startState:function(g){return{tokenize:null,context:new ft(-g,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(g,w){var _=w.context;if(g.sol()&&(_.align==null&&(_.align=!1),w.indented=g.indentation(),w.startOfLine=!0),g.eatSpace())return i(g,w),null;T=K=null;var k=(w.tokenize||V)(g,w);if(k=="comment"||k=="meta")return k;if(_.align==null&&(_.align=!0),T==";"||T==":"||T==","&&g.match(/^\s*(?:\/\/.*)?$/,!1))for(;w.context.type=="statement";)Ee(w);else if(T=="{")Ue(w,g.column(),"}");else if(T=="[")Ue(w,g.column(),"]");else if(T=="(")Ue(w,g.column(),")");else if(T=="}"){for(;_.type=="statement";)_=Ee(w);for(_.type=="}"&&(_=Ee(w));_.type=="statement";)_=Ee(w)}else T==_.type?Ee(w):B&&((_.type=="}"||_.type=="top")&&T!=";"||_.type=="statement"&&T=="newstatement")&&Ue(w,g.column(),"statement",g.current());if(k=="variable"&&(w.prevToken=="def"||t.typeFirstDefinitions&&sr(g,w,g.start)&&ct(w.context)&&g.match(/^\s*\(/,!1))&&(k="def"),M.token){var D=M.token(g,w,k);D!==void 0&&(k=D)}return k=="def"&&t.styleDefs===!1&&(k="variable"),w.startOfLine=!1,w.prevToken=K?"def":k||T,i(g,w),k},indent:function(g,w,_){if(g.tokenize!=V&&g.tokenize!=null||g.typeAtEndOfLine&&ct(g.context))return null;var k=g.context,D=w&&w.charAt(0),$=D==k.type;if(k.type=="statement"&&D=="}"&&(k=k.prev),t.dontIndentStatements)for(;k.type=="statement"&&t.dontIndentStatements.test(k.info);)k=k.prev;if(M.indent){var se=M.indent(g,k,w,_.unit);if(typeof se=="number")return se}var H=k.prev&&k.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(D)){for(;k.type!="top"&&k.type!="}";)k=k.prev;return k.indented}return k.type=="statement"?k.indented+(D=="{"?0:n||_.unit):k.align&&(!o||k.type!=")")?k.column+($?0:1):k.type==")"&&!$?k.indented+(n||_.unit):k.indented+($?0:_.unit)+(!$&&H&&!/^(?:case|default)\b/.test(w)?_.unit:0)},languageData:{indentOnInput:E?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(c).concat(Object.keys(l)).concat(Object.keys(d)).concat(Object.keys(O)),...t.languageData}}}function y(t){for(var n={},o=t.split(" "),c=0;c<o.length;++c)n[o[c]]=!0;return n}function le(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var Me="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",fr="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",dr="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",pr="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",fn=y("int long char short double float unsigned signed void bool"),dn=y("SEL instancetype id Class Protocol BOOL");function Le(t){return le(fn,t)||/.+_t$/.test(t)}function mr(t){return Le(t)||le(dn,t)}var ze="case do else for if switch while struct enum union",We="struct enum union";function de(t,n){if(!n.startOfLine)return!1;for(var o,c=null;o=t.peek();){if(o=="\\"&&t.match(/^.$/)){c=de;break}else if(o=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=c,"meta"}function He(t,n){return n.prevToken=="type"?"type":!1}function Ge(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function F(t){return t.eatWhile(/[\w\.']/),"number"}function fe(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var o=t.match(/^"([^\s\\()]{0,16})\(/);return o?(n.cpp11RawStringDelim=o[1],n.tokenize=ur,ur(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function hr(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function cr(t,n){for(var o;(o=t.next())!=null;)if(o=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function ur(t,n){var o=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),c=t.match(new RegExp(".*?\\)"+o+'"'));return c?n.tokenize=null:t.skipToEnd(),"string"}var gr=ee({name:"c",keywords:y(Me),types:Le,blockKeywords:y(ze),defKeywords:y(We),typeFirstDefinitions:!0,atoms:y("NULL true false"),isReservedIdentifier:Ge,hooks:{"#":de,"*":He}}),Dn=ee({name:"cpp",keywords:y(Me+" "+fr),types:Le,blockKeywords:y(ze+" class try catch"),defKeywords:y(We+" class namespace"),typeFirstDefinitions:!0,atoms:y("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:Ge,hooks:{"#":de,"*":He,u:fe,U:fe,L:fe,R:fe,0:F,1:F,2:F,3:F,4:F,5:F,6:F,7:F,8:F,9:F,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&hr(t.current()))return"def"}},namespaceSeparator:"::"}),Mn=ee({name:"java",keywords:y("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:y("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:y("catch class do else finally for if switch try while"),defKeywords:y("class interface enum @interface"),typeFirstDefinitions:!0,atoms:y("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=kr,n.tokenize(t,n)):!1}}}),yr=ee({name:"csharp",keywords:y("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:y("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:y("catch class do else finally for foreach if struct switch try while"),defKeywords:y("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:y("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=cr,cr(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function kr(t,n){for(var o=!1;!t.eol();){if(!o&&t.match('"""')){n.tokenize=null;break}o=t.next()=="\\"&&!o}return"string"}function De(t){return function(n,o){for(var c;c=n.next();)if(c=="*"&&n.eat("/"))if(t==1){o.tokenize=null;break}else return o.tokenize=De(t-1),o.tokenize(n,o);else if(c=="/"&&n.eat("*"))return o.tokenize=De(t+1),o.tokenize(n,o);return"comment"}}var Ln=ee({name:"scala",keywords:y("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:y("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:y("catch class enum do else finally for forSome if match switch try while"),defKeywords:y("class enum def object package trait type val var"),atoms:y("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=kr,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var o=n.context;return o.type=="}"&&o.align&&t.eat(">")?(n.context=new ft(o.indented,o.column,o.type,o.info,null,o.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function pn(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!t&&!c&&n.match('"')){d=!0;break}if(t&&n.match('"""')){d=!0;break}l=n.next(),!c&&l=="$"&&n.match("{")&&n.skipTo("}"),c=!c&&l=="\\"&&!t}return(d||!t)&&(o.tokenize=null),"string"}}var br=ee({name:"kotlin",keywords:y("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:y("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:y("catch class do else finally for if where try while enum"),defKeywords:y("class val var object interface fun"),atoms:y("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=pn(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1},indent:function(t,n,o,c){var l=o&&o.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&o=="")return t.indented;if(t.prevToken=="operator"&&o!="}"&&t.context.type!="}"||t.prevToken=="variable"&&l=="."||(t.prevToken=="}"||t.prevToken==")")&&l==".")return c*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(o||"").charAt(0)?0:c)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),zn=ee({name:"shader",keywords:y("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:y("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:y("for while do if else struct"),builtin:y("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:y("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":de}}),An=ee({name:"nesc",keywords:y(Me+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:Le,blockKeywords:y(ze),atoms:y("null true false"),hooks:{"#":de}}),On=ee({name:"objectivec",keywords:y(Me+" "+dr),types:mr,builtin:y(pr),blockKeywords:y(ze+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:y(We+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:y("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ge,hooks:{"#":de,"*":He}}),Cn=ee({name:"objectivecpp",keywords:y(Me+" "+dr+" "+fr),types:mr,builtin:y(pr),blockKeywords:y(ze+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:y(We+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:y("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ge,hooks:{"#":de,"*":He,u:fe,U:fe,L:fe,R:fe,0:F,1:F,2:F,3:F,4:F,5:F,6:F,7:F,8:F,9:F,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&hr(t.current()))return"def"}},namespaceSeparator:"::"}),Rn=ee({name:"squirrel",keywords:y("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:Le,blockKeywords:y("case catch class else for foreach if switch try while"),defKeywords:y("function local class"),typeFirstDefinitions:!0,atoms:y("true false null"),hooks:{"#":de}}),qe=null;function wr(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!c&&n.match('"')&&(t=="single"||n.match('""'))){d=!0;break}if(!c&&n.match("``")){qe=wr(t),d=!0;break}l=n.next(),c=t=="single"&&!c&&l=="\\"}return d&&(o.tokenize=null),"string"}}var Pn=ee({name:"ceylon",keywords:y("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:y("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:y("class dynamic function interface module object package value"),builtin:y("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:y("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=wr(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!qe||!t.match("`")?!1:(n.tokenize=qe,qe=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,o){if((o=="variable"||o=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function mn(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function xr(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function hn(t){return t.interpolationStack?t.interpolationStack.length:0}function ut(t,n,o,c){var l=!1;if(n.eat(t))if(n.eat(t))l=!0;else return"string";function d(v,I){for(var O=!1;!v.eol();){if(!c&&!O&&v.peek()=="$")return mn(I),I.tokenize=gn,"string";var M=v.next();if(M==t&&!O&&(!l||v.match(t+t))){I.tokenize=null;break}O=!c&&!O&&M=="\\"}return"string"}return o.tokenize=d,d(n,o)}function gn(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=yn,null}function yn(t,n){return t.eatWhile(/[\w_]/),n.tokenize=xr(n),"variable"}var jn=ee({name:"dart",keywords:y("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:y("try catch finally do else for if switch while"),builtin:y("void bool num int double dynamic var String Null Never"),atoms:y("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return ut("'",t,n,!1)},'"':function(t,n){return ut('"',t,n,!1)},r:function(t,n){var o=t.peek();return o=="'"||o=='"'?ut(t.next(),t,n,!0):!1},"}":function(t,n){return hn(n)>0?(n.tokenize=xr(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1},token:function(t,n,o){if(o=="variable"){var c=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(c.test(t.current()))return"type"}}}});function Qe(t){var n=t.statementIndent,o=t.jsonld,c=t.json||o,l=t.typescript,d=t.wordCharacters||/[\w$\xa1-\uffff]/,v=(function(){function e(Y){return{type:Y,style:"keyword"}}var r=e("keyword a"),a=e("keyword b"),f=e("keyword c"),h=e("keyword d"),N=e("operator"),z={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:a,do:a,try:a,finally:a,return:h,break:h,continue:h,new:e("new"),delete:f,void:f,throw:f,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:N,typeof:N,instanceof:N,true:z,false:z,null:z,undefined:z,NaN:z,Infinity:z,this:e("this"),class:e("class"),super:e("atom"),yield:f,export:e("export"),import:e("import"),extends:f,await:f}})(),I=/[+\-*&%=<>!?|~^@]/,O=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function M(e){for(var r=!1,a,f=!1;(a=e.next())!=null;){if(!r){if(a=="/"&&!f)return;a=="["?f=!0:f&&a=="]"&&(f=!1)}r=!r&&a=="\\"}}var j,B;function E(e,r,a){return j=e,B=a,r}function A(e,r){var a=e.next();if(a=='"'||a=="'")return r.tokenize=ne(a),r.tokenize(e,r);if(a=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return E("number","number");if(a=="."&&e.match(".."))return E("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(a))return E(a);if(a=="="&&e.eat(">"))return E("=>","operator");if(a=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return E("number","number");if(/\d/.test(a))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),E("number","number");if(a=="/")return e.eat("*")?(r.tokenize=Z,Z(e,r)):e.eat("/")?(e.skipToEnd(),E("comment","comment")):un(e,r,1)?(M(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),E("regexp","string.special")):(e.eat("="),E("operator","operator",e.current()));if(a=="`")return r.tokenize=W,W(e,r);if(a=="#"&&e.peek()=="!")return e.skipToEnd(),E("meta","meta");if(a=="#"&&e.eatWhile(d))return E("variable","property");if(a=="<"&&e.match("!--")||a=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),E("comment","comment");if(I.test(a))return(a!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(a=="!"||a=="=")&&e.eat("="):/[<>*+\-|&?]/.test(a)&&(e.eat(a),a==">"&&e.eat(a))),a=="?"&&e.eat(".")?E("."):E("operator","operator",e.current());if(d.test(a)){e.eatWhile(d);var f=e.current();if(r.lastType!="."){if(v.propertyIsEnumerable(f)){var h=v[f];return E(h.type,h.style,f)}if(f=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return E("async","keyword",f)}return E("variable","variable",f)}}function ne(e){return function(r,a){var f=!1,h;if(o&&r.peek()=="@"&&r.match(O))return a.tokenize=A,E("jsonld-keyword","meta");for(;(h=r.next())!=null&&!(h==e&&!f);)f=!f&&h=="\\";return f||(a.tokenize=A),E("string","string")}}function Z(e,r){for(var a=!1,f;f=e.next();){if(f=="/"&&a){r.tokenize=A;break}a=f=="*"}return E("comment","comment")}function W(e,r){for(var a=!1,f;(f=e.next())!=null;){if(!a&&(f=="`"||f=="$"&&e.eat("{"))){r.tokenize=A;break}a=!a&&f=="\\"}return E("quasi","string.special",e.current())}var J="([{}])";function p(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var a=e.string.indexOf("=>",e.start);if(!(a<0)){if(l){var f=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,a));f&&(a=f.index)}for(var h=0,N=!1,z=a-1;z>=0;--z){var Y=e.string.charAt(z),te=J.indexOf(Y);if(te>=0&&te<3){if(!h){++z;break}if(--h==0){Y=="("&&(N=!0);break}}else if(te>=3&&te<6)++h;else if(d.test(Y))N=!0;else if(/["'\/`]/.test(Y))for(;;--z){if(z==0)return;var Ne=e.string.charAt(z-1);if(Ne==Y&&e.string.charAt(z-2)!="\\"){z--;break}}else if(N&&!h){++z;break}}N&&!h&&(r.fatArrowAt=z)}}var R={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function T(e,r,a,f,h,N){this.indented=e,this.column=r,this.type=a,this.prev=h,this.info=N,f!=null&&(this.align=f)}function K(e,r){for(var a=e.localVars;a;a=a.next)if(a.name==r)return!0;for(var f=e.context;f;f=f.prev)for(var a=f.vars;a;a=a.next)if(a.name==r)return!0}function V(e,r,a,f,h){var N=e.cc;for(s.state=e,s.stream=h,s.marked=null,s.cc=N,s.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var z=N.length?N.pop():c?P:C;if(z(a,f)){for(;N.length&&N[N.length-1].lex;)N.pop()();return s.marked?s.marked:a=="variable"&&K(e,f)?"variableName.local":r}}}var s={state:null,column:null,marked:null,cc:null};function b(){for(var e=arguments.length-1;e>=0;e--)s.cc.push(arguments[e])}function i(){return b.apply(null,arguments),!0}function g(e,r){for(var a=r;a;a=a.next)if(a.name==e)return!0;return!1}function w(e){var r=s.state;if(s.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var a=_(e,r.context);if(a!=null){r.context=a;return}}else if(!g(e,r.localVars)){r.localVars=new $(e,r.localVars);return}}t.globalVars&&!g(e,r.globalVars)&&(r.globalVars=new $(e,r.globalVars))}function _(e,r){if(r)if(r.block){var a=_(e,r.prev);return a?a==r.prev?r:new D(a,r.vars,!0):null}else return g(e,r.vars)?r:new D(r.prev,new $(e,r.vars),!1);else return null}function k(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function D(e,r,a){this.prev=e,this.vars=r,this.block=a}function $(e,r){this.name=e,this.next=r}var se=new $("this",new $("arguments",null));function H(){s.state.context=new D(s.state.context,s.state.localVars,!1),s.state.localVars=se}function G(){s.state.context=new D(s.state.context,s.state.localVars,!0),s.state.localVars=null}H.lex=G.lex=!0;function Q(){s.state.localVars=s.state.context.vars,s.state.context=s.state.context.prev}Q.lex=!0;function u(e,r){var a=function(){var f=s.state,h=f.indented;if(f.lexical.type=="stat")h=f.lexical.indented;else for(var N=f.lexical;N&&N.type==")"&&N.align;N=N.prev)h=N.indented;f.lexical=new T(h,s.stream.column(),e,null,f.lexical,r)};return a.lex=!0,a}function m(){var e=s.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}m.lex=!0;function x(e){function r(a){return a==e?i():e==";"||a=="}"||a==")"||a=="]"?b():i(r)}return r}function C(e,r){return e=="var"?i(u("vardef",r),tt,x(";"),m):e=="keyword a"?i(u("form"),Ze,C,m):e=="keyword b"?i(u("form"),C,m):e=="keyword d"?s.stream.match(/^\s*$/,!1)?i():i(u("stat"),ye,x(";"),m):e=="debugger"?i(x(";")):e=="{"?i(u("}"),G,Re,m,Q):e==";"?i():e=="if"?(s.state.lexical.info=="else"&&s.state.cc[s.state.cc.length-1]==m&&s.state.cc.pop()(),i(u("form"),Ze,C,m,vt)):e=="function"?i(ue):e=="for"?i(u("form"),G,St,C,Q,m):e=="class"||l&&r=="interface"?(s.marked="keyword",i(u("form",e=="class"?e:r),Tt,m)):e=="variable"?l&&r=="declare"?(s.marked="keyword",i(C)):l&&(r=="module"||r=="enum"||r=="type")&&s.stream.match(/^\s*\w/,!1)?(s.marked="keyword",r=="enum"?i(Et):r=="type"?i(_t,x("operator"),L,x(";")):i(u("form"),re,x("{"),u("}"),Re,m,m)):l&&r=="namespace"?(s.marked="keyword",i(u("form"),P,C,m)):l&&r=="abstract"?(s.marked="keyword",i(C)):i(u("stat"),Ur):e=="switch"?i(u("form"),Ze,x("{"),u("}","switch"),G,Re,m,m,Q):e=="case"?i(P,x(":")):e=="default"?i(x(":")):e=="catch"?i(u("form"),H,Fr,C,m,Q):e=="export"?i(u("stat"),nn,m):e=="import"?i(u("stat"),on,m):e=="async"?i(C):r=="@"?i(P,C):b(u("stat"),P,x(";"),m)}function Fr(e){if(e=="(")return i(ge,x(")"))}function P(e,r){return yt(e,r,!1)}function X(e,r){return yt(e,r,!0)}function Ze(e){return e!="("?b():i(u(")"),ye,x(")"),m)}function yt(e,r,a){if(s.state.fatArrowAt==s.stream.start){var f=a?bt:kt;if(e=="(")return i(H,u(")"),U(ge,")"),m,x("=>"),f,Q);if(e=="variable")return b(H,re,x("=>"),f,Q)}var h=a?ke:me;return R.hasOwnProperty(e)?i(h):e=="function"?i(ue,h):e=="class"||l&&r=="interface"?(s.marked="keyword",i(u("form"),rn,m)):e=="keyword c"||e=="async"?i(a?X:P):e=="("?i(u(")"),ye,x(")"),m,h):e=="operator"||e=="spread"?i(a?X:P):e=="["?i(u("]"),ln,m,h):e=="{"?_e(Ce,"}",null,h):e=="quasi"?b(Oe,h):e=="new"?i(Vr(a)):i()}function ye(e){return e.match(/[;\}\)\],]/)?b():b(P)}function me(e,r){return e==","?i(ye):ke(e,r,!1)}function ke(e,r,a){var f=a==!1?me:ke,h=a==!1?P:X;if(e=="=>")return i(H,a?bt:kt,Q);if(e=="operator")return/\+\+|--/.test(r)||l&&r=="!"?i(f):l&&r=="<"&&s.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(u(">"),U(L,">"),m,f):r=="?"?i(P,x(":"),h):i(h);if(e=="quasi")return b(Oe,f);if(e!=";"){if(e=="(")return _e(X,")","call",f);if(e==".")return i(qr,f);if(e=="[")return i(u("]"),ye,x("]"),m,f);if(l&&r=="as")return s.marked="keyword",i(L,f);if(e=="regexp")return s.state.lastType=s.marked="operator",s.stream.backUp(s.stream.pos-s.stream.start-1),i(h)}}function Oe(e,r){return e!="quasi"?b():r.slice(r.length-2)!="${"?i(Oe):i(ye,Kr)}function Kr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=W,i(Oe)}function kt(e){return p(s.stream,s.state),b(e=="{"?C:P)}function bt(e){return p(s.stream,s.state),b(e=="{"?C:X)}function Vr(e){return function(r){return r=="."?i(e?$r:Br):r=="variable"&&l?i(Zr,e?ke:me):b(e?X:P)}}function Br(e,r){if(r=="target")return s.marked="keyword",i(me)}function $r(e,r){if(r=="target")return s.marked="keyword",i(ke)}function Ur(e){return e==":"?i(m,C):b(me,x(";"),m)}function qr(e){if(e=="variable")return s.marked="property",i()}function Ce(e,r){if(e=="async")return s.marked="property",i(Ce);if(e=="variable"||s.style=="keyword"){if(s.marked="property",r=="get"||r=="set")return i(Wr);var a;return l&&s.state.fatArrowAt==s.stream.start&&(a=s.stream.match(/^\s*:\s*/,!1))&&(s.state.fatArrowAt=s.stream.pos+a[0].length),i(he)}else{if(e=="number"||e=="string")return s.marked=o?"property":s.style+" property",i(he);if(e=="jsonld-keyword")return i(he);if(l&&k(r))return s.marked="keyword",i(Ce);if(e=="[")return i(P,be,x("]"),he);if(e=="spread")return i(X,he);if(r=="*")return s.marked="keyword",i(Ce);if(e==":")return b(he)}}function Wr(e){return e!="variable"?b(he):(s.marked="property",i(ue))}function he(e){if(e==":")return i(X);if(e=="(")return b(ue)}function U(e,r,a){function f(h,N){if(a?a.indexOf(h)>-1:h==","){var z=s.state.lexical;return z.info=="call"&&(z.pos=(z.pos||0)+1),i(function(Y,te){return Y==r||te==r?b():b(e)},f)}return h==r||N==r?i():a&&a.indexOf(";")>-1?b(e):i(x(r))}return function(h,N){return h==r||N==r?i():b(e,f)}}function _e(e,r,a){for(var f=3;f<arguments.length;f++)s.cc.push(arguments[f]);return i(u(r,a),U(e,r),m)}function Re(e){return e=="}"?i():b(C,Re)}function be(e,r){if(l){if(e==":")return i(L);if(r=="?")return i(be)}}function Hr(e,r){if(l&&(e==":"||r=="in"))return i(L)}function wt(e){if(l&&e==":")return s.stream.match(/^\s*\w+\s+is\b/,!1)?i(P,Gr,L):i(L)}function Gr(e,r){if(r=="is")return s.marked="keyword",i()}function L(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return s.marked="keyword",i(r=="typeof"?X:L);if(e=="variable"||r=="void")return s.marked="type",i(oe);if(r=="|"||r=="&")return i(L);if(e=="string"||e=="number"||e=="atom")return i(oe);if(e=="[")return i(u("]"),U(L,"]",","),m,oe);if(e=="{")return i(u("}"),Xe,m,oe);if(e=="(")return i(U(et,")"),Qr,oe);if(e=="<")return i(U(L,">"),L);if(e=="quasi")return b(Ye,oe)}function Qr(e){if(e=="=>")return i(L)}function Xe(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Xe):b(Te,Xe)}function Te(e,r){if(e=="variable"||s.style=="keyword")return s.marked="property",i(Te);if(r=="?"||e=="number"||e=="string")return i(Te);if(e==":")return i(L);if(e=="[")return i(x("variable"),Hr,x("]"),Te);if(e=="(")return b(xe,Te);if(!e.match(/[;\}\)\],]/))return i()}function Ye(e,r){return e!="quasi"?b():r.slice(r.length-2)!="${"?i(Ye):i(L,Jr)}function Jr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=W,i(Ye)}function et(e,r){return e=="variable"&&s.stream.match(/^\s*[?:]/,!1)||r=="?"?i(et):e==":"?i(L):e=="spread"?i(et):b(L)}function oe(e,r){if(r=="<")return i(u(">"),U(L,">"),m,oe);if(r=="|"||e=="."||r=="&")return i(L);if(e=="[")return i(L,x("]"),oe);if(r=="extends"||r=="implements")return s.marked="keyword",i(L);if(r=="?")return i(L,x(":"),L)}function Zr(e,r){if(r=="<")return i(u(">"),U(L,">"),m,oe)}function Pe(){return b(L,Xr)}function Xr(e,r){if(r=="=")return i(L)}function tt(e,r){return r=="enum"?(s.marked="keyword",i(Et)):b(re,be,ce,en)}function re(e,r){if(l&&k(r))return s.marked="keyword",i(re);if(e=="variable")return w(r),i();if(e=="spread")return i(re);if(e=="[")return _e(Yr,"]");if(e=="{")return _e(xt,"}")}function xt(e,r){return e=="variable"&&!s.stream.match(/^\s*:/,!1)?(w(r),i(ce)):(e=="variable"&&(s.marked="property"),e=="spread"?i(re):e=="}"?b():e=="["?i(P,x("]"),x(":"),xt):i(x(":"),re,ce))}function Yr(){return b(re,ce)}function ce(e,r){if(r=="=")return i(X)}function en(e){if(e==",")return i(tt)}function vt(e,r){if(e=="keyword b"&&r=="else")return i(u("form","else"),C,m)}function St(e,r){if(r=="await")return i(St);if(e=="(")return i(u(")"),tn,m)}function tn(e){return e=="var"?i(tt,we):e=="variable"?i(we):b(we)}function we(e,r){return e==")"?i():e==";"?i(we):r=="in"||r=="of"?(s.marked="keyword",i(P,we)):b(P,we)}function ue(e,r){if(r=="*")return s.marked="keyword",i(ue);if(e=="variable")return w(r),i(ue);if(e=="(")return i(H,u(")"),U(ge,")"),m,wt,C,Q);if(l&&r=="<")return i(u(">"),U(Pe,">"),m,ue)}function xe(e,r){if(r=="*")return s.marked="keyword",i(xe);if(e=="variable")return w(r),i(xe);if(e=="(")return i(H,u(")"),U(ge,")"),m,wt,Q);if(l&&r=="<")return i(u(">"),U(Pe,">"),m,xe)}function _t(e,r){if(e=="keyword"||e=="variable")return s.marked="type",i(_t);if(r=="<")return i(u(">"),U(Pe,">"),m)}function ge(e,r){return r=="@"&&i(P,ge),e=="spread"?i(ge):l&&k(r)?(s.marked="keyword",i(ge)):l&&e=="this"?i(be,ce):b(re,be,ce)}function rn(e,r){return e=="variable"?Tt(e,r):je(e,r)}function Tt(e,r){if(e=="variable")return w(r),i(je)}function je(e,r){if(r=="<")return i(u(">"),U(Pe,">"),m,je);if(r=="extends"||r=="implements"||l&&e==",")return r=="implements"&&(s.marked="keyword"),i(l?L:P,je);if(e=="{")return i(u("}"),ae,m)}function ae(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||l&&k(r))&&s.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return s.marked="keyword",i(ae);if(e=="variable"||s.style=="keyword")return s.marked="property",i(Fe,ae);if(e=="number"||e=="string")return i(Fe,ae);if(e=="[")return i(P,be,x("]"),Fe,ae);if(r=="*")return s.marked="keyword",i(ae);if(l&&e=="(")return b(xe,ae);if(e==";"||e==",")return i(ae);if(e=="}")return i();if(r=="@")return i(P,ae)}function Fe(e,r){if(r=="!"||r=="?")return i(Fe);if(e==":")return i(L,ce);if(r=="=")return i(X);var a=s.state.lexical.prev,f=a&&a.info=="interface";return b(f?xe:ue)}function nn(e,r){return r=="*"?(s.marked="keyword",i(rt,x(";"))):r=="default"?(s.marked="keyword",i(P,x(";"))):e=="{"?i(U(Nt,"}"),rt,x(";")):b(C)}function Nt(e,r){if(r=="as")return s.marked="keyword",i(x("variable"));if(e=="variable")return b(X,Nt)}function on(e){return e=="string"?i():e=="("?b(P):e=="."?b(me):b(Ke,It,rt)}function Ke(e,r){return e=="{"?_e(Ke,"}"):(e=="variable"&&w(r),r=="*"&&(s.marked="keyword"),i(an))}function It(e){if(e==",")return i(Ke,It)}function an(e,r){if(r=="as")return s.marked="keyword",i(Ke)}function rt(e,r){if(r=="from")return s.marked="keyword",i(P)}function ln(e){return e=="]"?i():b(U(X,"]"))}function Et(){return b(u("form"),re,x("{"),u("}"),U(sn,"}"),m,m)}function sn(){return b(re,ce)}function cn(e,r){return e.lastType=="operator"||e.lastType==","||I.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function un(e,r,a){return r.tokenize==A&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(a||0)))}return{name:t.name,startState:function(e){var r={tokenize:A,lastType:"sof",cc:[],lexical:new T(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new D(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),p(e,r)),r.tokenize!=Z&&e.eatSpace())return null;var a=r.tokenize(e,r);return j=="comment"?a:(r.lastType=j=="operator"&&(B=="++"||B=="--")?"incdec":j,V(r,a,j,B,e))},indent:function(e,r,a){if(e.tokenize==Z||e.tokenize==W)return null;if(e.tokenize!=A)return 0;var f=r&&r.charAt(0),h=e.lexical,N;if(!/^\s*else\b/.test(r))for(var z=e.cc.length-1;z>=0;--z){var Y=e.cc[z];if(Y==m)h=h.prev;else if(Y!=vt&&Y!=Q)break}for(;(h.type=="stat"||h.type=="form")&&(f=="}"||(N=e.cc[e.cc.length-1])&&(N==me||N==ke)&&!/^[,\.=+\-*:?[\(]/.test(r));)h=h.prev;n&&h.type==")"&&h.prev.type=="stat"&&(h=h.prev);var te=h.type,Ne=f==te;return te=="vardef"?h.indented+(e.lastType=="operator"||e.lastType==","?h.info.length+1:0):te=="form"&&f=="{"?h.indented:te=="form"?h.indented+a.unit:te=="stat"?h.indented+(cn(e,r)?n||a.unit:0):h.info=="switch"&&!Ne&&t.doubleIndentSwitch!=!1?h.indented+(/^(?:case|default)\b/.test(r)?a.unit:2*a.unit):h.align?h.column+(Ne?0:1):h.indented+(Ne?0:a.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:c?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var Kn=Qe({name:"javascript"}),Vn=Qe({name:"json",json:!0}),Bn=Qe({name:"json",jsonld:!0}),vr=Qe({name:"typescript",typescript:!0});var dt=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g,Ae=new RegExp(dt.source.replace("[{}]","[{}()[\\]]"),"g");function Sr(t,n){return n?bn(t):kn(t)}function kn(t){for(let n of["solve","main"]){let o=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!o)continue;let c=o.index+o[0].length;dt.lastIndex=c;let l=1,d=-1,v;for(;l&&(v=dt.exec(t));)v[0]==="{"?l++:v[0]==="}"&&!--l&&(d=v.index);if(!(d<0))return _r(t,c,d)}return-1}function bn(t){for(let n of["solve","main"]){let o=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!o)continue;let c=o.index+o[0].length,l=c;for(let d of t.slice(c+1).split(`
`)){if(d.trim()&&d.length-d.trimStart().length<=o[1].length)break;l+=d.length+1}return _r(t,c,Math.min(l,t.length))}return-1}function _r(t,n,o){let c=n,l=-1,d=-1,v=t.slice(n,o).split(`
`);for(let I=0;I<v.length;I++){let O=v[I],M=c+O.length;(I&&I<v.length-1||I&&O.trim())&&(O.trim()?/^\s*(return\b|pass\s*$)/.test(O)||(l=c+O.trimEnd().length):O&&d<0&&(d=M)),c=M+1}return d>=0?d:l>=0?l:n}var Tr=q.domEventHandlers({beforeinput(t,n){if(t.inputType!=="insertText"||!t.data||t.isComposing||n.composing||!t.cancelable||n.state.readOnly)return!1;t.preventDefault();let{from:o,to:c}=n.state.selection.main,l=()=>n.state.update(n.state.replaceSelection(t.data),{userEvent:"input.type",scrollIntoView:!0});return n.state.facet(q.inputHandler).some(d=>d(n,o,c,t.data,l))||n.dispatch(l()),!0}});function wn(t,n){let o=[];Ae.lastIndex=0;for(let l;(l=Ae.exec(t))&&l.index<n;)l[0]==="{"||l[0]==="("||l[0]==="["?o.push(l):(l[0]==="}"||l[0]===")"||l[0]==="]")&&o.pop();let c=o.at(-1);return{at:c?c.index:-1,loose:!!(c&&c[0]!=="{")}}function xn(t){let n=0;Ae.lastIndex=0;for(let o;o=Ae.exec(t);)if(o[0]==="{")n++;else if(o[0]==="}"&&--n<0)return!1;return!n}var Nr=nt.high(q.inputHandler.of((t,n,o,c)=>{if(c!=="}"||n!==o||t.state.selection.ranges.length>1)return!1;let{doc:l}=t.state,d=l.lineAt(n);if(d.text.trim()||d.number===l.lines)return!1;let v=l.line(d.number+1),I=v.text.search(/\S/);return v.text[I]!=="}"||!xn(l.toString())?!1:(t.dispatch({changes:{from:d.from,to:v.from},selection:{anchor:d.from+I+1},scrollIntoView:!0,userEvent:"input.type"}),!0)})),vn=/^\s*(case\b|default\s*:|public\s*:|private\s*:|protected\s*:)/,Ir=Kt.of((t,n)=>{let{doc:o}=t.state,c=o.lineAt(n),l=/^\s*\}/.test(t.textAfterPos(n));if(!l){let M=t.lineAt(n,-1),j=M.from<n?M.text.slice(0,n-M.from):"";for(let B=c.number-1;!j.trim()&&B>0;B--)j=o.line(B).text;if(!/[;}]\s*(\/\/.*)?$/.test(j))return}let d=o.toString(),{at:v,loose:I}=wn(d,n);if(v<0||I)return;let O=o.lineAt(v);if(l)return t.lineIndent(O.from);for(let M=O.number+1;M<=o.lines&&o.line(M).from<n;M++){let j=o.line(M);if(j.text.trim())return vn.test(j.text)||/^\s*[#}]/.test(j.text)?void 0:t.lineIndent(j.from)}}),pt=new WeakMap,Er=nt.high(q.inputHandler.of((t,n,o,c)=>{let l=pt.get(t);if(pt.delete(t),n!==o||c.length!==1||t.state.selection.ranges.length>1)return!1;let d=l?.at===n?l.count:0;if(c===" ")return pt.set(t,{at:n+1,count:d+1}),!1;let v=t.state.doc.lineAt(n),I=n-v.from,O=Bt(t.state);return!d||d===I||d%O||/\S/.test(v.text.slice(0,I))||v.text.slice(0,I).includes("	")?!1:(t.dispatch({changes:{from:v.from,to:n,insert:" ".repeat(d)+c},selection:{anchor:v.from+d+1},scrollIntoView:!0,userEvent:"input.type"}),!0)}));var Dr=/Mac/.test(navigator.platform),Mr=1e3,mt=!1,Lr=new WeakMap;function ht(t,n=!0){ir(t),Lr.get(t)?.(n)}function ie(t,n={},...o){let c=document.createElement(t);for(let[l,d]of Object.entries(n))l in c?c[l]=d:c.setAttribute(l,d);return c.append(...o),c}function Sn(t){let n=$e(t.state),o=(p,R,T)=>ie("input",{type:"text",placeholder:p,"aria-label":p,value:R,spellcheck:!1,autocomplete:"off",...T?{"main-field":"true"}:{}}),c=o("Find",n.search,!0),l=o("Replace with",n.replace),d=ie("output",{className:"cm-find-count","aria-live":"polite"}),v=(p,R,T)=>{let K=ie("button",{type:"button",title:R,"aria-label":R,"aria-pressed":String(T),className:"cm-find-flag"},p);return K.onclick=()=>{K.setAttribute("aria-pressed",String(K.getAttribute("aria-pressed")!=="true")),E()},K},I=v("Aa","Match case",n.caseSensitive),O=v("ab","Whole word",n.wholeWord),M=v(".*","Regular expression",n.regexp),j=p=>p.getAttribute("aria-pressed")==="true",B=(p,R,T)=>{let K=ie("button",{type:"button",title:R,"aria-label":R},p);return K.onclick=()=>{T(t),A()},K};function E(){let p=new tr({search:c.value,replace:l.value,caseSensitive:j(I),wholeWord:j(O),regexp:j(M)});p.eq($e(t.state))||t.dispatch({effects:ot.of(p)}),A()}function A(){let p=$e(t.state);if(J.classList.remove("cm-find-none"),!p.search)return d.textContent="",0;if(!p.valid)return d.textContent="Bad pattern",J.classList.add("cm-find-none"),0;let{from:R,to:T}=t.state.selection.main,K=p.getCursor(t.state),V=0,s=0;for(let b=K.next();!b.done&&V<Mr;b=K.next())V++,b.value.from===R&&b.value.to===T&&(s=V);return d.textContent=V?(s?s+" of ":"")+V+(V===Mr?"+":"")+(s?"":V===1?" match":" matches"):"No matches",J.classList.toggle("cm-find-none",!V),V}let ne=ie("button",{type:"button",className:"cm-find-more",title:Dr?"Replace (\u2318\u2325F)":"Replace (Ctrl+H)","aria-label":"Show replace"},"\u203A"),Z=ie("div",{className:"cm-find-row cm-find-second"},ie("span",{className:"cm-find-field"},l),B("Replace","Replace this match",st),B("Replace all","Replace every match",p=>{let R=A();R&&nr(p)&&p.dom.dispatchEvent(new CustomEvent("verd:replaced",{bubbles:!0,detail:{total:R,text:l.value}}))}));function W(p,R){mt=p,Z.hidden=!p,ne.setAttribute("aria-expanded",String(p)),R&&(p?l:c).focus()}ne.onclick=()=>W(Z.hidden,!0);let J=ie("div",{className:"cm-find",role:"search","aria-label":"Find and replace"},ie("div",{className:"cm-find-row"},ne,ie("span",{className:"cm-find-field"},c,I,O,M),d,B("\u2191","Previous match (Shift+Enter)",lt),B("\u2193","Next match (Enter)",at),B("\u2715","Close (Esc)",p=>{ve(p),p.focus()})),Z);return W(mt),Lr.set(t,p=>W(!0,p)),c.oninput=l.oninput=E,J.onkeydown=p=>{if(Dr?p.metaKey&&p.altKey&&p.code==="KeyF":p.ctrlKey&&p.key.toLowerCase()==="h")return p.preventDefault(),p.stopPropagation(),W(!0,!0);p.key==="Escape"?(p.preventDefault(),p.stopPropagation(),ve(t),t.focus()):p.key==="Tab"&&!p.shiftKey&&p.target===c&&mt?(p.preventDefault(),l.focus(),l.select()):p.key==="Enter"&&!p.ctrlKey&&!p.metaKey&&p.target.tagName==="INPUT"&&(p.preventDefault(),(p.target===l?st:p.shiftKey?lt:at)(t),A())},{dom:J,top:!0,mount(){c.select(),A()},update(p){(p.docChanged||p.selectionSet)&&A();for(let R of p.transactions)for(let T of R.effects)T.is(ot)&&T.value.search!==c.value&&(c.value=T.value.search,A())}}}var zr=er({top:!0,createPanel:Sn});var Ar=Mt.define(),gt=class extends zt{constructor(n,o,c){super(),this.severity=n,this.text=o,this.old=c}eq(n){return n.old===this.old&&n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+(this.old?"old":this.severity),n.setAttribute("role","note"),n.textContent=this.text,n}},Je=class extends Rt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},_n={error:new Je("error"),warning:new Je("warning")},Tn=Dt.define({create:()=>[],update(t,n){for(let o of n.effects)if(o.is(Ar))return o.value;return!n.docChanged||!t.length?t:t.map(o=>{let c=n.startState.doc.lineAt(o.from),l=o.old||!!n.changes.touchesRange(c.from,c.to);return{...o,old:l,from:n.newDoc.lineAt(n.changes.mapPos(o.from,-1)).from}}).filter(o=>!o.old||n.newDoc.lineAt(o.from).length)},provide:t=>[q.decorations.compute([t],n=>{let o=[];for(let c of n.field(t)){let l=n.doc.lineAt(c.from);c.old||o.push(Be.line({class:"cm-diag-line cm-diag-"+c.severity}).range(l.from)),o.push(Be.widget({widget:new gt(c.severity,c.message,c.old),block:!0,side:1}).range(l.to))}return Be.set(o,!0)}),Pt.compute([t],n=>Lt.of(n.field(t).filter(o=>!o.old).map(o=>_n[o.severity].range(o.from)),!0))]}),Or=Tn;function Cr(t,n){let o=new Map;for(let l of n){if(!(l.line>=1)||l.line>t.doc.lines)continue;let d=l.severity==="warning"?"warning":"error",v=o.get(l.line);v?.message.split(`
`).includes(String(l.message))||(v?(v.message.length<600&&(v.message+=`
`+l.message),d==="error"&&(v.severity=d)):o.set(l.line,{from:t.doc.line(l.line).from,severity:d,message:String(l.message),column:l.column}))}let c=[...o.values()].sort((l,d)=>l.from-d.from);return{effect:Ar.of(c),first:c.find(l=>l.severity==="error")||c[0]}}var Nn=new Set(["c","cpp","cc","cxx","h","hpp","java","cs","js","ts","kt","rs","go"]),Se=()=>import("./cm-cpp-B5LF5LBE.js"),Rr={c:Se,cpp:Se,cc:Se,cxx:Se,h:Se,hpp:Se,py:()=>import("./cm-python-2LRXFBYA.js"),java:()=>import("./cm-java-WCCP2WQB.js"),rs:()=>import("./cm-rust-35DFBMG6.js"),go:()=>import("./cm-go-EQQZ7DAU.js"),js:()=>import("./cm-javascript-4QZKJVJL.js")},Pr={c:gr,cs:yr,kt:br,ts:vr},pe=(t,n,o)=>({tag:t,color:"var(--syn-"+n+")",...o}),In=Ut.define([pe([S.keyword,S.modifier,S.controlKeyword,S.definitionKeyword,S.moduleKeyword,S.operatorKeyword,S.self],"kw"),pe([S.typeName,S.className,S.namespace,S.standard(S.typeName)],"type"),pe([S.function(S.variableName),S.function(S.propertyName),S.function(S.definition(S.variableName)),S.macroName,S.standard(S.variableName)],"fn"),pe([S.string,S.character,S.special(S.string),S.regexp,S.escape],"str"),pe([S.number,S.bool,S.null,S.atom],"num"),pe([S.meta,S.processingInstruction,S.annotation],"meta"),pe(S.comment,"com",{fontStyle:"var(--comment-style,italic)"}),pe([S.operator,S.definitionOperator,S.compareOperator,S.arithmeticOperator,S.logicOperator,S.updateOperator],"op"),{tag:[S.punctuation,S.separator,S.bracket],color:"var(--quiet)"},{tag:[S.variableName,S.propertyName],color:"var(--ink)"}]);function jr({wrap:t,relative:n,brackets:o=!0,indent:c="4"}){let l=c==="tab";return[jt(n?{formatNumber:(d,v)=>{if(d>v.doc.lines)return String(d);let I=v.doc.lineAt(v.selection.main.head).number;return String(d===I?d:Math.abs(d-I))}}:{}),t?q.lineWrapping:[],o?[ar(),Nr]:[],Vt.of(l?"	":" ".repeat(Number(c))),Ve.tabSize.of(l?4:Number(c))]}var En=q.editorAttributes.compute(["selection"],t=>t.selection.ranges.some(n=>!n.empty)?{class:"cm-selecting"}:{});function hi(t,{source:n,path:o,onChange:c,onSave:l,onPosition:d,onRun:v,onReview:I,onQuit:O,onMap:M,onMode:j,look:B={},line:E=1,left:A}){let ne=new Ie,Z=new Ie,W=new Ie,J=new Ie,p=o.split(".").pop(),R=()=>Pr[p]?Ht.define(Pr[p]):[],T=n.replace(/\r\n?/g,`
`),K=[Z.of([]),W.of([]),ne.of(jr(B)),zr,Ft(),Ct(),Tr,Er,Nn.has(p)?Ir:[],Gt({minDepth:5e3}),Ot(),En,Yt({minSelectionLength:2}),Wt(),$t(),J.of(Rr[p]?[]:R()),qt(In),Or,At.of([{key:"Escape",run:ve},...lr,...Zt,...Jt,...or,Xt,{key:"Mod-h",mac:"Mod-Alt-f",run:u=>(ht(u),!0)}]),q.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),q.updateListener.of(u=>{if(u.docChanged&&c(u.state.doc),u.docChanged||u.selectionSet){b(u.state);let m=u.view.scrollDOM,{head:x}=u.state.selection.main;m.scrollLeft&&(x-u.state.doc.lineAt(x).from+8)*u.view.defaultCharacterWidth<m.clientWidth-60&&requestAnimationFrame(()=>m.scrollLeft=0)}})],V=A?.state.doc===T,s=V?Ve.fromJSON(A.state,{extensions:K},{history:it}):Ve.create({doc:T,extensions:K});function b(u){if(!d)return;let m=u.selection.main.head,x=u.doc.lineAt(m);d(x.number,m-x.from+1)}let i=new q({parent:t,state:s}),g=!1;Rr[p]?.().then(({grammar:u})=>{g||i.dispatch({effects:J.reconfigure(u())})},()=>{g||i.dispatch({effects:J.reconfigure(R())})});let w=E>1&&E<=s.doc.lines?s.doc.line(E).to:Sr(T,p==="py");V&&!(E>1)?requestAnimationFrame(()=>{g||(i.scrollDOM.scrollTop=A.top)}):w>=0&&i.dispatch({selection:{anchor:w},effects:q.scrollIntoView(w,{y:"center"})}),b(i.state);let _=V&&A.steps||[],k=0,D=new ResizeObserver(([u])=>{let m=k,x=i.scrollDOM;if(k=u.contentRect.height,g||!m||k>=m-20)return;let C=i.lineBlockAt(i.state.selection.main.head);C.top>=x.scrollTop&&C.top<x.scrollTop+m&&C.bottom>x.scrollTop+k-16&&i.dispatch({effects:q.scrollIntoView(i.state.selection.main.head,{y:"end",yMargin:24})})});D.observe(i.scrollDOM),i.contentDOM.addEventListener("blur",()=>setTimeout(()=>{!g&&document.hasFocus()&&[document.body,i.scrollDOM].includes(document.activeElement)&&i.scrollDOM.matches(":hover")&&i.focus()}));let $=0,se=0,H,G,Q=[];return{doc:()=>i.state.doc,focus:()=>i.focus(),look(u){i.dispatch({effects:ne.reconfigure(jr(u))}),i.requestMeasure()},undo(){Qt(i)},leave:()=>({state:i.state.toJSON({history:it}),top:i.scrollDOM.scrollTop,steps:_,vim:G?G.remember(i):A?.vim}),type(u){i.dispatch(i.state.replaceSelection(u),{userEvent:"input.type",scrollIntoView:!0})},find(){rr(i.state)?(ve(i),i.focus()):ht(i,!1)},diagnostics(u){let{effect:m,first:x}=Cr(i.state,u||[]);i.dispatch({effects:x?[m,q.scrollIntoView(x.from,{y:"center"})]:m})},goto(u,m=1){if(!(u>=1)||u>i.state.doc.lines)return;let x=i.state.doc.line(u),C=Math.min(x.to,x.from+Math.max(0,m-1));i.dispatch({selection:{anchor:C},effects:q.scrollIntoView(C,{y:"center"})}),i.focus()},remap(u){Q=u,G?.remap(Q)},async vim(u){let m=++$,x=u&&await import("./cm-vim-AOIKBKXI.js");m===$&&(G=x,G?.remap?.(Q),i.dispatch({effects:Z.reconfigure(G?G.bindings(i,{save:l,run:v,submit:I,quit:O,map:M},_):[])}),G&&(A?.vim&&G.recall(i,V?A.vim:{registers:A.vim.registers}),G.watch(i,j||(()=>{}))))},async intelligence(u){let m=++se;if(H?.disconnect(),H=void 0,i.dispatch({effects:W.reconfigure([])}),!["manual","auto"].includes(u.mode))return;let{connect:x}=await import("./cm-intelligence-ZMAFINVV.js");m===se&&(H=x(i,u),i.dispatch({effects:W.reconfigure(H.extensions)}))},command(u){return H?.command(u)},destroy(){g=!0,D.disconnect(),++$,++se,H?.disconnect(),i.destroy()}}}export{hi as createView};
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
