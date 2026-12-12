import{b as In,e as En,n as Nn,o as Ln,q as Dn,t as On}from"./cm-chunk-Q3M2AP4P.js";import{$ as _n,B as je,C as mn,E as yn,G as bn,O as xn,P as wn,R as U,V as vn,aa as Sn,ba as Tn,da as zn,m as Qe,r as Xe}from"./cm-chunk-5GU266JA.js";function nn(n,t,o,c,h,w){this.indented=n,this.column=t,this.type=o,this.info=c,this.align=h,this.prev=w}function Re(n,t,o,c){var h=n.indented;return n.context&&n.context.type=="statement"&&o!="statement"&&(h=n.context.indented),n.context=new nn(h,t,o,c,null,n.context)}function ve(n){var t=n.context.type;return(t==")"||t=="]"||t=="}")&&(n.indented=n.context.indented),n.context=n.context.prev}function An(n,t,o){if(t.prevToken=="variable"||t.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(n.string.slice(0,o))||t.typeAtEndOfLine&&n.column()==n.indentation())return!0}function Ye(n){for(;;){if(!n||n.type=="top")return!0;if(n.type=="}"&&n.prev.info!="namespace")return!1;n=n.prev}}function G(n){var t=n.statementIndentUnit,o=n.dontAlignCalls,c=n.keywords||{},h=n.types||{},w=n.builtin||{},v=n.blockKeywords||{},_=n.defKeywords||{},T=n.atoms||{},E=n.hooks||{},C=n.multiLineStrings,R=n.indentStatements!==!1,N=n.indentSwitch!==!1,B=n.namespaceSeparator,V=n.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,F=n.numberStart||/[\d\.]/,K=n.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,J=n.isOperatorChar||/[+\-*&%=<>!?|\/]/,oe=n.isIdentifierChar||/[\w\$_\xa1-\uffff]/,fe=n.isReservedIdentifier||!1,M,f;function s(k,p){var b=k.next();if(E[b]){var y=E[b](k,p);if(y!==!1)return y}if(b=='"'||b=="'")return p.tokenize=a(b),p.tokenize(k,p);if(F.test(b)){if(k.backUp(1),k.match(K))return"number";k.next()}if(V.test(b))return M=b,null;if(b=="/"){if(k.eat("*"))return p.tokenize=u,u(k,p);if(k.eat("/"))return k.skipToEnd(),"comment"}if(J.test(b)){for(;!k.match(/^\/[\/*]/,!1)&&k.eat(J););return"operator"}if(k.eatWhile(oe),B)for(;k.match(B);)k.eatWhile(oe);var L=k.current();return te(c,L)?(te(v,L)&&(M="newstatement"),te(_,L)&&(f=!0),"keyword"):te(h,L)?"type":te(w,L)||fe&&fe(L)?(te(v,L)&&(M="newstatement"),"builtin"):te(T,L)?"atom":"variable"}function a(k){return function(p,b){for(var y=!1,L,q=!1;(L=p.next())!=null;){if(L==k&&!y){q=!0;break}y=!y&&L=="\\"}return(q||!(y||C))&&(b.tokenize=null),"string"}}function u(k,p){for(var b=!1,y;y=k.next();){if(y=="/"&&b){p.tokenize=null;break}b=y=="*"}return"comment"}function i(k,p){n.typeFirstDefinitions&&k.eol()&&Ye(p.context)&&(p.typeAtEndOfLine=An(k,p,k.pos))}return{name:n.name,startState:function(k){return{tokenize:null,context:new nn(-k,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(k,p){var b=p.context;if(k.sol()&&(b.align==null&&(b.align=!1),p.indented=k.indentation(),p.startOfLine=!0),k.eatSpace())return i(k,p),null;M=f=null;var y=(p.tokenize||s)(k,p);if(y=="comment"||y=="meta")return y;if(b.align==null&&(b.align=!0),M==";"||M==":"||M==","&&k.match(/^\s*(?:\/\/.*)?$/,!1))for(;p.context.type=="statement";)ve(p);else if(M=="{")Re(p,k.column(),"}");else if(M=="[")Re(p,k.column(),"]");else if(M=="(")Re(p,k.column(),")");else if(M=="}"){for(;b.type=="statement";)b=ve(p);for(b.type=="}"&&(b=ve(p));b.type=="statement";)b=ve(p)}else M==b.type?ve(p):R&&((b.type=="}"||b.type=="top")&&M!=";"||b.type=="statement"&&M=="newstatement")&&Re(p,k.column(),"statement",k.current());if(y=="variable"&&(p.prevToken=="def"||n.typeFirstDefinitions&&An(k,p,k.start)&&Ye(p.context)&&k.match(/^\s*\(/,!1))&&(y="def"),E.token){var L=E.token(k,p,y);L!==void 0&&(y=L)}return y=="def"&&n.styleDefs===!1&&(y="variable"),p.startOfLine=!1,p.prevToken=f?"def":y||M,i(k,p),y},indent:function(k,p,b){if(k.tokenize!=s&&k.tokenize!=null||k.typeAtEndOfLine&&Ye(k.context))return null;var y=k.context,L=p&&p.charAt(0),q=L==y.type;if(y.type=="statement"&&L=="}"&&(y=y.prev),n.dontIndentStatements)for(;y.type=="statement"&&n.dontIndentStatements.test(y.info);)y=y.prev;if(E.indent){var Ie=E.indent(k,y,p,b.unit);if(typeof Ie=="number")return Ie}var ee=y.prev&&y.prev.info=="switch";if(n.allmanIndentation&&/[{(]/.test(L)){for(;y.type!="top"&&y.type!="}";)y=y.prev;return y.indented}return y.type=="statement"?y.indented+(L=="{"?0:t||b.unit):y.align&&(!o||y.type!=")")?y.column+(q?0:1):y.type==")"&&!q?y.indented+(t||b.unit):y.indented+(q?0:b.unit)+(!q&&ee&&!/^(?:case|default)\b/.test(p)?b.unit:0)},languageData:{indentOnInput:N?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(c).concat(Object.keys(h)).concat(Object.keys(w)).concat(Object.keys(T)),...n.languageData}}}function m(n){for(var t={},o=n.split(" "),c=0;c<o.length;++c)t[o[c]]=!0;return t}function te(n,t){return typeof n=="function"?n(t):n.propertyIsEnumerable(t)}var Se="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",jn="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",Rn="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",Pn="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",Ar=m("int long char short double float unsigned signed void bool"),Fr=m("SEL instancetype id Class Protocol BOOL");function Te(n){return te(Ar,n)||/.+_t$/.test(n)}function Cn(n){return Te(n)||te(Fr,n)}var ze="case do else for if switch while struct enum union",Ce="struct enum union";function ce(n,t){if(!t.startOfLine)return!1;for(var o,c=null;o=n.peek();){if(o=="\\"&&n.match(/^.$/)){c=ce;break}else if(o=="/"&&n.match(/^\/[\/\*]/,!1))break;n.next()}return t.tokenize=c,"meta"}function Be(n,t){return t.prevToken=="type"?"type":!1}function $e(n){return!n||n.length<2||n[0]!="_"?!1:n[1]=="_"||n[1]!==n[1].toLowerCase()}function j(n){return n.eatWhile(/[\w\.']/),"number"}function ue(n,t){if(n.backUp(1),n.match(/^(?:R|u8R|uR|UR|LR)/)){var o=n.match(/^"([^\s\\()]{0,16})\(/);return o?(t.cpp11RawStringDelim=o[1],t.tokenize=Mn,Mn(n,t)):!1}return n.match(/^(?:u8|u|U|L)/)?n.match(/^["']/,!1)?"string":!1:(n.next(),!1)}function Bn(n){var t=/(\w+)::~?(\w+)$/.exec(n);return t&&t[1]==t[2]}function Fn(n,t){for(var o;(o=n.next())!=null;)if(o=='"'&&!n.eat('"')){t.tokenize=null;break}return"string"}function Mn(n,t){var o=t.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),c=n.match(new RegExp(".*?\\)"+o+'"'));return c?t.tokenize=null:n.skipToEnd(),"string"}var $n=G({name:"c",keywords:m(Se),types:Te,blockKeywords:m(ze),defKeywords:m(Ce),typeFirstDefinitions:!0,atoms:m("NULL true false"),isReservedIdentifier:$e,hooks:{"#":ce,"*":Be}}),Ue=G({name:"cpp",keywords:m(Se+" "+jn),types:Te,blockKeywords:m(ze+" class try catch"),defKeywords:m(Ce+" class namespace"),typeFirstDefinitions:!0,atoms:m("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:$e,hooks:{"#":ce,"*":Be,u:ue,U:ue,L:ue,R:ue,0:j,1:j,2:j,3:j,4:j,5:j,6:j,7:j,8:j,9:j,token:function(n,t,o){if(o=="variable"&&n.peek()=="("&&(t.prevToken==";"||t.prevToken==null||t.prevToken=="}")&&Bn(n.current()))return"def"}},namespaceSeparator:"::"}),Un=G({name:"java",keywords:m("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:m("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:m("catch class do else finally for if switch try while"),defKeywords:m("class interface enum @interface"),typeFirstDefinitions:!0,atoms:m("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(n){return n.match("interface",!1)?!1:(n.eatWhile(/[\w\$_]/),"meta")},'"':function(n,t){return n.match(/""$/)?(t.tokenize=Kn,t.tokenize(n,t)):!1}}}),Vn=G({name:"csharp",keywords:m("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:m("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:m("catch class do else finally for foreach if struct switch try while"),defKeywords:m("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:m("true false null"),hooks:{"@":function(n,t){return n.eat('"')?(t.tokenize=Fn,Fn(n,t)):(n.eatWhile(/[\w\$_]/),"meta")}}});function Kn(n,t){for(var o=!1;!n.eol();){if(!o&&n.match('"""')){t.tokenize=null;break}o=n.next()=="\\"&&!o}return"string"}function _e(n){return function(t,o){for(var c;c=t.next();)if(c=="*"&&t.eat("/"))if(n==1){o.tokenize=null;break}else return o.tokenize=_e(n-1),o.tokenize(t,o);else if(c=="/"&&t.eat("*"))return o.tokenize=_e(n+1),o.tokenize(t,o);return"comment"}}var Xr=G({name:"scala",keywords:m("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:m("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:m("catch class enum do else finally for forSome if match switch try while"),defKeywords:m("class enum def object package trait type val var"),atoms:m("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(n){return n.eatWhile(/[\w\$_]/),"meta"},'"':function(n,t){return n.match('""')?(t.tokenize=Kn,t.tokenize(n,t)):!1},"'":function(n){return n.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(n.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(n,t){var o=t.context;return o.type=="}"&&o.align&&n.eat(">")?(t.context=new nn(o.indented,o.column,o.type,o.info,null,o.prev),"operator"):!1},"/":function(n,t){return n.eat("*")?(t.tokenize=_e(1),t.tokenize(n,t)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function Mr(n){return function(t,o){for(var c=!1,h,w=!1;!t.eol();){if(!n&&!c&&t.match('"')){w=!0;break}if(n&&t.match('"""')){w=!0;break}h=t.next(),!c&&h=="$"&&t.match("{")&&t.skipTo("}"),c=!c&&h=="\\"&&!n}return(w||!n)&&(o.tokenize=null),"string"}}var qn=G({name:"kotlin",keywords:m("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:m("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:m("catch class do else finally for if where try while enum"),defKeywords:m("class val var object interface fun"),atoms:m("true false null this"),hooks:{"@":function(n){return n.eatWhile(/[\w\$_]/),"meta"},"*":function(n,t){return t.prevToken=="."?"variable":"operator"},'"':function(n,t){return t.tokenize=Mr(n.match('""')),t.tokenize(n,t)},"/":function(n,t){return n.eat("*")?(t.tokenize=_e(1),t.tokenize(n,t)):!1},indent:function(n,t,o,c){var h=o&&o.charAt(0);if((n.prevToken=="}"||n.prevToken==")")&&o=="")return n.indented;if(n.prevToken=="operator"&&o!="}"&&n.context.type!="}"||n.prevToken=="variable"&&h=="."||(n.prevToken=="}"||n.prevToken==")")&&h==".")return c*2+t.indented;if(t.align&&t.type=="}")return t.indented+(n.context.type==(o||"").charAt(0)?0:c)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),Yr=G({name:"shader",keywords:m("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:m("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:m("for while do if else struct"),builtin:m("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:m("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":ce}}),et=G({name:"nesc",keywords:m(Se+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:Te,blockKeywords:m(ze),atoms:m("null true false"),hooks:{"#":ce}}),nt=G({name:"objectivec",keywords:m(Se+" "+Rn),types:Cn,builtin:m(Pn),blockKeywords:m(ze+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:m(Ce+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:m("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:$e,hooks:{"#":ce,"*":Be}}),rt=G({name:"objectivecpp",keywords:m(Se+" "+Rn+" "+jn),types:Cn,builtin:m(Pn),blockKeywords:m(ze+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:m(Ce+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:m("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:$e,hooks:{"#":ce,"*":Be,u:ue,U:ue,L:ue,R:ue,0:j,1:j,2:j,3:j,4:j,5:j,6:j,7:j,8:j,9:j,token:function(n,t,o){if(o=="variable"&&n.peek()=="("&&(t.prevToken==";"||t.prevToken==null||t.prevToken=="}")&&Bn(n.current()))return"def"}},namespaceSeparator:"::"}),tt=G({name:"squirrel",keywords:m("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:Te,blockKeywords:m("case catch class else for foreach if switch try while"),defKeywords:m("function local class"),typeFirstDefinitions:!0,atoms:m("true false null"),hooks:{"#":ce}}),Pe=null;function Wn(n){return function(t,o){for(var c=!1,h,w=!1;!t.eol();){if(!c&&t.match('"')&&(n=="single"||t.match('""'))){w=!0;break}if(!c&&t.match("``")){Pe=Wn(n),w=!0;break}h=t.next(),c=n=="single"&&!c&&h=="\\"}return w&&(o.tokenize=null),"string"}}var it=G({name:"ceylon",keywords:m("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(n){var t=n.charAt(0);return t===t.toUpperCase()&&t!==t.toLowerCase()},blockKeywords:m("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:m("class dynamic function interface module object package value"),builtin:m("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:m("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(n){return n.eatWhile(/[\w\$_]/),"meta"},'"':function(n,t){return t.tokenize=Wn(n.match('""')?"triple":"single"),t.tokenize(n,t)},"`":function(n,t){return!Pe||!n.match("`")?!1:(t.tokenize=Pe,Pe=null,t.tokenize(n,t))},"'":function(n){return n.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(n.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(n,t,o){if((o=="variable"||o=="type")&&t.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function jr(n){(n.interpolationStack||(n.interpolationStack=[])).push(n.tokenize)}function Zn(n){return(n.interpolationStack||(n.interpolationStack=[])).pop()}function Rr(n){return n.interpolationStack?n.interpolationStack.length:0}function en(n,t,o,c){var h=!1;if(t.eat(n))if(t.eat(n))h=!0;else return"string";function w(v,_){for(var T=!1;!v.eol();){if(!c&&!T&&v.peek()=="$")return jr(_),_.tokenize=Pr,"string";var E=v.next();if(E==n&&!T&&(!h||v.match(n+n))){_.tokenize=null;break}T=!c&&!T&&E=="\\"}return"string"}return o.tokenize=w,w(t,o)}function Pr(n,t){return n.eat("$"),n.eat("{")?t.tokenize=null:t.tokenize=Cr,null}function Cr(n,t){return n.eatWhile(/[\w_]/),t.tokenize=Zn(t),"variable"}var ot=G({name:"dart",keywords:m("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:m("try catch finally do else for if switch while"),builtin:m("void bool num int double dynamic var String Null Never"),atoms:m("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(n){return n.eatWhile(/[\w\$_\.]/),"meta"},"'":function(n,t){return en("'",n,t,!1)},'"':function(n,t){return en('"',n,t,!1)},r:function(n,t){var o=n.peek();return o=="'"||o=='"'?en(n.next(),n,t,!0):!1},"}":function(n,t){return Rr(t)>0?(t.tokenize=Zn(t),null):!1},"/":function(n,t){return n.eat("*")?(t.tokenize=_e(1),t.tokenize(n,t)):!1},token:function(n,t,o){if(o=="variable"){var c=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(c.test(n.current()))return"type"}}}});function rn(n){return new RegExp("^(("+n.join(")|(")+"))\\b")}var Br=rn(["and","or","not","is"]),Gn=["as","assert","break","class","continue","def","del","elif","else","except","finally","for","from","global","if","import","lambda","pass","raise","return","try","while","with","yield","in","False","True"],Hn=["abs","all","any","bin","bool","bytearray","callable","chr","classmethod","compile","complex","delattr","dict","dir","divmod","enumerate","eval","filter","float","format","frozenset","getattr","globals","hasattr","hash","help","hex","id","input","int","isinstance","issubclass","iter","len","list","locals","map","max","memoryview","min","next","object","oct","open","ord","pow","property","range","repr","reversed","round","set","setattr","slice","sorted","staticmethod","str","sum","super","tuple","type","vars","zip","__import__","NotImplemented","Ellipsis","__debug__"];function Y(n){return n.scopes[n.scopes.length-1]}function Jn(n){for(var t="error",o=n.delimiters||n.singleDelimiters||/^[\(\)\[\]\{\}@,:`=;\.\\]/,c=[n.singleOperators,n.doubleOperators,n.doubleDelimiters,n.tripleDelimiters,n.operators||/^([-+*/%\/&|^]=?|[<>=]+|\/\/=?|\*\*=?|!=|[~!@]|\.\.\.)/],h=0;h<c.length;h++)c[h]||c.splice(h--,1);var w=n.hangingIndent,v=Gn,_=Hn;n.extra_keywords!=null&&(v=v.concat(n.extra_keywords)),n.extra_builtins!=null&&(_=_.concat(n.extra_builtins));var T=!(n.version&&Number(n.version)<3);if(T){var E=n.identifiers||/^[_A-Za-z\u00A1-\uFFFF][_A-Za-z0-9\u00A1-\uFFFF]*/;v=v.concat(["nonlocal","None","aiter","anext","async","await","breakpoint","match","case"]),_=_.concat(["ascii","bytes","exec","print"]);var C=new RegExp(`^(([rbuf]|(br)|(rb)|(fr)|(rf))?('{3}|"{3}|['"]))`,"i")}else{var E=n.identifiers||/^[_A-Za-z][_A-Za-z0-9]*/;v=v.concat(["exec","print"]),_=_.concat(["apply","basestring","buffer","cmp","coerce","execfile","file","intern","long","raw_input","reduce","reload","unichr","unicode","xrange","None"]);var C=new RegExp(`^(([rubf]|(ur)|(br))?('{3}|"{3}|['"]))`,"i")}var R=rn(v),N=rn(_);function B(f,s){var a=f.sol()&&s.lastToken!="\\";if(a&&(s.indent=f.indentation()),a&&Y(s).type=="py"){var u=Y(s).offset;if(f.eatSpace()){var i=f.indentation();return i>u?J(f,s):i<u&&fe(f,s)&&f.peek()!="#"&&(s.errorToken=!0),null}else{var k=V(f,s);return u>0&&fe(f,s)&&(k+=" "+t),k}}return V(f,s)}function V(f,s,a){if(f.eatSpace())return null;if(!a&&f.match(/^#.*/))return"comment";if(f.match(/^[0-9\.]/,!1)){var u=!1;if(f.match(/^[\d_]*\.\d+(e[\+\-]?\d+)?/i)&&(u=!0),f.match(/^[\d_]+\.\d*/)&&(u=!0),f.match(/^\.\d+/)&&(u=!0),u)return f.eat(/J/i),"number";var i=!1;if(f.match(/^0x[0-9a-f_]+/i)&&(i=!0),f.match(/^0b[01_]+/i)&&(i=!0),f.match(/^0o[0-7_]+/i)&&(i=!0),f.match(/^[1-9][\d_]*(e[\+\-]?[\d_]+)?/)&&(f.eat(/J/i),i=!0),f.match(/^0(?![\dx])/i)&&(i=!0),i)return f.eat(/L/i),"number"}if(f.match(C)){var k=f.current().toLowerCase().indexOf("f")!==-1;return k?(s.tokenize=F(f.current(),s.tokenize),s.tokenize(f,s)):(s.tokenize=K(f.current(),s.tokenize),s.tokenize(f,s))}for(var p=0;p<c.length;p++)if(f.match(c[p]))return"operator";return f.match(o)?"punctuation":s.lastToken=="."&&f.match(E)?"property":f.match(R)||f.match(Br)?"keyword":f.match(N)?"builtin":f.match(/^(self|cls)\b/)?"self":f.match(E)?s.lastToken=="def"||s.lastToken=="class"?"def":"variable":(f.next(),a?null:t)}function F(f,s){for(;"rubf".indexOf(f.charAt(0).toLowerCase())>=0;)f=f.substr(1);var a=f.length==1,u="string";function i(p){return function(b,y){var L=V(b,y,!0);return L=="punctuation"&&(b.current()=="{"?y.tokenize=i(p+1):b.current()=="}"&&(p>1?y.tokenize=i(p-1):y.tokenize=k)),L}}function k(p,b){for(;!p.eol();)if(p.eatWhile(/[^'"\{\}\\]/),p.eat("\\")){if(p.next(),a&&p.eol())return u}else{if(p.match(f))return b.tokenize=s,u;if(p.match("{{"))return u;if(p.match("{",!1))return b.tokenize=i(0),p.current()?u:b.tokenize(p,b);if(p.match("}}"))return u;if(p.match("}"))return t;p.eat(/['"]/)}if(a){if(n.singleLineStringErrors)return t;b.tokenize=s}return u}return k.isString=!0,k}function K(f,s){for(;"rubf".indexOf(f.charAt(0).toLowerCase())>=0;)f=f.substr(1);var a=f.length==1,u="string";function i(k,p){for(;!k.eol();)if(k.eatWhile(/[^'"\\]/),k.eat("\\")){if(k.next(),a&&k.eol())return u}else{if(k.match(f))return p.tokenize=s,u;k.eat(/['"]/)}if(a){if(n.singleLineStringErrors)return t;p.tokenize=s}return u}return i.isString=!0,i}function J(f,s){for(;Y(s).type!="py";)s.scopes.pop();s.scopes.push({offset:Y(s).offset+f.indentUnit,type:"py",align:null})}function oe(f,s,a){var u=f.match(/^[\s\[\{\(]*(?:#|$)/,!1)?null:f.column()+1;s.scopes.push({offset:s.indent+(w||f.indentUnit),type:a,align:u})}function fe(f,s){for(var a=f.indentation();s.scopes.length>1&&Y(s).offset>a;){if(Y(s).type!="py")return!0;s.scopes.pop()}return Y(s).offset!=a}function M(f,s){f.sol()&&(s.beginningOfLine=!0,s.dedent=!1);var a=s.tokenize(f,s),u=f.current();if(s.beginningOfLine&&u=="@")return f.match(E,!1)?"meta":T?"operator":t;if(/\S/.test(u)&&(s.beginningOfLine=!1),(a=="variable"||a=="builtin")&&s.lastToken=="meta"&&(a="meta"),(u=="pass"||u=="return")&&(s.dedent=!0),u=="lambda"&&(s.lambda=!0),u==":"&&!s.lambda&&Y(s).type=="py"&&f.match(/^\s*(?:#|$)/,!1)&&J(f,s),u.length==1&&!/string|comment/.test(a)){var i="[({".indexOf(u);if(i!=-1&&oe(f,s,"])}".slice(i,i+1)),i="])}".indexOf(u),i!=-1)if(Y(s).type==u)s.indent=s.scopes.pop().offset-(w||f.indentUnit);else return t}return s.dedent&&f.eol()&&Y(s).type=="py"&&s.scopes.length>1&&s.scopes.pop(),a}return{name:"python",startState:function(){return{tokenize:B,scopes:[{offset:0,type:"py",align:null}],indent:0,lastToken:null,lambda:!1,dedent:0}},token:function(f,s){var a=s.errorToken;a&&(s.errorToken=!1);var u=M(f,s);return u&&u!="comment"&&(s.lastToken=u=="keyword"||u=="punctuation"?f.current():u),u=="punctuation"&&(u=null),f.eol()&&s.lambda&&(s.lambda=!1),a?t:u},indent:function(f,s,a){if(f.tokenize!=B)return f.tokenize.isString?null:0;var u=Y(f),i=u.type==s.charAt(0)||u.type=="py"&&!f.dedent&&/^(else:|elif |except |finally:)/.test(s);return u.align!=null?u.align-(i?1:0):u.offset-(i?w||a.unit:0)},languageData:{autocomplete:Gn.concat(Hn).concat(["exec","print"]),indentOnInput:/^\s*([\}\]\)]|else:|elif |except |finally:)$/,commentTokens:{line:"#"},closeBrackets:{brackets:["(","[","{","'",'"',"'''",'"""']}}}}var $r=function(n){return n.split(" ")},Qn=Jn({}),lt=Jn({extra_keywords:$r("by cdef cimport cpdef ctypedef enum except extern gil include nogil property public readonly struct union DEF IF ELIF ELSE")});function Xn(n){Yn(n,"start");var t={},o=n.languageData||{},c=!1;for(var h in n)if(h!=o&&n.hasOwnProperty(h))for(var w=t[h]=[],v=n[h],_=0;_<v.length;_++){var T=v[_];w.push(new Kr(T,n)),(T.indent||T.dedent)&&(c=!0)}return{name:o.name,startState:function(){return{state:"start",pending:null,indent:c?[]:null}},copyState:function(E){var C={state:E.state,pending:E.pending,indent:E.indent&&E.indent.slice(0)};return E.stack&&(C.stack=E.stack.slice(0)),C},token:qr(t),indent:Wr(t,o),mergeTokens:o.mergeTokens,languageData:o}}function Yn(n,t){if(!n.hasOwnProperty(t))throw new Error("Undefined state "+t+" in simple mode")}function Ur(n,t){if(!n)return/(?:)/;var o="";return n instanceof RegExp?(n.ignoreCase&&(o="i"),n.unicode&&(o+="u"),n=n.source):n=String(n),new RegExp((t===!1?"":"^")+"(?:"+n+")",o)}function Vr(n){if(!n)return null;if(n.apply)return n;if(typeof n=="string")return n.replace(/\./g," ");for(var t=[],o=0;o<n.length;o++)t.push(n[o]&&n[o].replace(/\./g," "));return t}function Kr(n,t){(n.next||n.push)&&Yn(t,n.next||n.push),this.regex=Ur(n.regex),this.token=Vr(n.token),this.data=n}function qr(n){return function(t,o){if(o.pending){var c=o.pending.shift();return o.pending.length==0&&(o.pending=null),t.pos+=c.text.length,c.token}for(var h=n[o.state],w=0;w<h.length;w++){var v=h[w],_=(!v.data.sol||t.sol())&&t.match(v.regex);if(_){v.data.next?o.state=v.data.next:v.data.push?((o.stack||(o.stack=[])).push(o.state),o.state=v.data.push):v.data.pop&&o.stack&&o.stack.length&&(o.state=o.stack.pop()),v.data.indent&&o.indent.push(t.indentation()+t.indentUnit),v.data.dedent&&o.indent.pop();var T=v.token;if(T&&T.apply&&(T=T(_)),_.length>2&&v.token&&typeof v.token!="string"){o.pending=[];for(var E=2;E<_.length;E++)_[E]&&o.pending.push({text:_[E],token:v.token[E-1]});return t.backUp(_[0].length-(_[1]?_[1].length:0)),T[0]}else return T&&T.join?T[0]:T}}return t.next(),null}}function Wr(n,t){return function(o,c){if(o.indent==null||t.dontIndentStates&&t.dontIndentStates.indexOf(o.state)>-1)return null;var h=o.indent.length-1,w=n[o.state];e:for(;;){for(var v=0;v<w.length;v++){var _=w[v];if(_.data.dedent&&_.data.dedentIfLineStart!==!1){var T=_.regex.exec(c);if(T&&T[0]){h--,(_.next||_.push)&&(w=n[_.next||_.push]),c=c.slice(T[0].length);continue e}}}break}return h<0?0:o.indent[h]}}var er=Xn({start:[{regex:/b?"/,token:"string",next:"string"},{regex:/b?r"/,token:"string",next:"string_raw"},{regex:/b?r#+"/,token:"string",next:"string_raw_hash"},{regex:/'(?:[^'\\]|\\(?:[nrt0'"]|x[\da-fA-F]{2}|u\{[\da-fA-F]{6}\}))'/,token:"string.special"},{regex:/b'(?:[^']|\\(?:['\\nrt0]|x[\da-fA-F]{2}))'/,token:"string.special"},{regex:/(?:(?:[0-9][0-9_]*)(?:(?:[Ee][+-]?[0-9_]+)|\.[0-9_]+(?:[Ee][+-]?[0-9_]+)?)(?:f32|f64)?)|(?:0(?:b[01_]+|(?:o[0-7_]+)|(?:x[0-9a-fA-F_]+))|(?:[0-9][0-9_]*))(?:u8|u16|u32|u64|i8|i16|i32|i64|isize|usize)?/,token:"number"},{regex:/(let(?:\s+mut)?|fn|enum|mod|struct|type|union)(\s+)([a-zA-Z_][a-zA-Z0-9_]*)/,token:["keyword",null,"def"]},{regex:/(?:abstract|alignof|as|async|await|box|break|continue|const|crate|do|dyn|else|enum|extern|fn|for|final|if|impl|in|loop|macro|match|mod|move|offsetof|override|priv|proc|pub|pure|ref|return|self|sizeof|static|struct|super|trait|type|typeof|union|unsafe|unsized|use|virtual|where|while|yield)\b/,token:"keyword"},{regex:/\b(?:Self|isize|usize|char|bool|u8|u16|u32|u64|f16|f32|f64|i8|i16|i32|i64|str|Option)\b/,token:"atom"},{regex:/\b(?:true|false|Some|None|Ok|Err)\b/,token:"builtin"},{regex:/\b(fn)(\s+)([a-zA-Z_][a-zA-Z0-9_]*)/,token:["keyword",null,"def"]},{regex:/#!?\[.*\]/,token:"meta"},{regex:/\/\/.*/,token:"comment"},{regex:/\/\*/,token:"comment",next:"comment"},{regex:/[-+\/*=<>!]+/,token:"operator"},{regex:/[a-zA-Z_]\w*!/,token:"macroName"},{regex:/[a-zA-Z_]\w*/,token:"variable"},{regex:/[\{\[\(]/,indent:!0},{regex:/[\}\]\)]/,dedent:!0}],string:[{regex:/"/,token:"string",next:"start"},{regex:/(?:[^\\"]|\\(?:.|$))*/,token:"string"}],string_raw:[{regex:/"/,token:"string",next:"start"},{regex:/[^"]*/,token:"string"}],string_raw_hash:[{regex:/"#+/,token:"string",next:"start"},{regex:/(?:[^"]|"(?!#))*/,token:"string"}],comment:[{regex:/.*?\*\//,token:"comment",next:"start"},{regex:/.*/,token:"comment"}],languageData:{name:"rust",dontIndentStates:["comment"],indentOnInput:/^\s*\}$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}}}});var Zr={break:!0,case:!0,chan:!0,const:!0,continue:!0,default:!0,defer:!0,else:!0,fallthrough:!0,for:!0,func:!0,go:!0,goto:!0,if:!0,import:!0,interface:!0,map:!0,package:!0,range:!0,return:!0,select:!0,struct:!0,switch:!0,type:!0,var:!0,bool:!0,byte:!0,complex64:!0,complex128:!0,float32:!0,float64:!0,int8:!0,int16:!0,int32:!0,int64:!0,string:!0,uint8:!0,uint16:!0,uint32:!0,uint64:!0,int:!0,uint:!0,uintptr:!0,error:!0,rune:!0,any:!0,comparable:!0},Gr={true:!0,false:!0,iota:!0,nil:!0,append:!0,cap:!0,close:!0,complex:!0,copy:!0,delete:!0,imag:!0,len:!0,make:!0,new:!0,panic:!0,print:!0,println:!0,real:!0,recover:!0},nr=/[+\-*&^%:=<>!|\/]/,ie;function Ve(n,t){var o=n.next();if(o=='"'||o=="'"||o=="`")return t.tokenize=Hr(o),t.tokenize(n,t);if(/[\d\.]/.test(o))return o=="."?n.match(/^[0-9]+([eE][\-+]?[0-9]+)?/):o=="0"?n.match(/^[xX][0-9a-fA-F]+/)||n.match(/^0[0-7]+/):n.match(/^[0-9]*\.?[0-9]*([eE][\-+]?[0-9]+)?/),"number";if(/[\[\]{}\(\),;\:\.]/.test(o))return ie=o,null;if(o=="/"){if(n.eat("*"))return t.tokenize=rr,rr(n,t);if(n.eat("/"))return n.skipToEnd(),"comment"}if(nr.test(o))return n.eatWhile(nr),"operator";n.eatWhile(/[\w\$_\xa1-\uffff]/);var c=n.current();return Zr.propertyIsEnumerable(c)?((c=="case"||c=="default")&&(ie="case"),"keyword"):Gr.propertyIsEnumerable(c)?"atom":"variable"}function Hr(n){return function(t,o){for(var c=!1,h,w=!1;(h=t.next())!=null;){if(h==n&&!c){w=!0;break}c=!c&&n!="`"&&h=="\\"}return(w||!(c||n=="`"))&&(o.tokenize=Ve),"string"}}function rr(n,t){for(var o=!1,c;c=n.next();){if(c=="/"&&o){t.tokenize=Ve;break}o=c=="*"}return"comment"}function ir(n,t,o,c,h){this.indented=n,this.column=t,this.type=o,this.align=c,this.prev=h}function tn(n,t,o){return n.context=new ir(n.indented,t,o,null,n.context)}function tr(n){if(n.context.prev){var t=n.context.type;return(t==")"||t=="]"||t=="}")&&(n.indented=n.context.indented),n.context=n.context.prev}}var or={name:"go",startState:function(n){return{tokenize:null,context:new ir(-n,0,"top",!1),indented:0,startOfLine:!0}},token:function(n,t){var o=t.context;if(n.sol()&&(o.align==null&&(o.align=!1),t.indented=n.indentation(),t.startOfLine=!0,o.type=="case"&&(o.type="}")),n.eatSpace())return null;ie=null;var c=(t.tokenize||Ve)(n,t);return c=="comment"||(o.align==null&&(o.align=!0),ie=="{"?tn(t,n.column(),"}"):ie=="["?tn(t,n.column(),"]"):ie=="("?tn(t,n.column(),")"):ie=="case"?o.type="case":(ie=="}"&&o.type=="}"||ie==o.type)&&tr(t),t.startOfLine=!1),c},indent:function(n,t,o){if(n.tokenize!=Ve&&n.tokenize!=null)return null;var c=n.context,h=t&&t.charAt(0);if(c.type=="case"&&/^(?:case|default)\b/.test(t))return c.indented;var w=h==c.type;return c.align?c.column+(w?0:1):c.indented+(w?0:o.unit)},languageData:{indentOnInput:/^\s([{}]|case |default\s*:)$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}}}};function Ke(n){var t=n.statementIndent,o=n.jsonld,c=n.json||o,h=n.typescript,w=n.wordCharacters||/[\w$\xa1-\uffff]/,v=(function(){function e(Z){return{type:Z,style:"keyword"}}var r=e("keyword a"),l=e("keyword b"),d=e("keyword c"),g=e("keyword d"),I=e("operator"),O={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:l,do:l,try:l,finally:l,return:g,break:g,continue:g,new:e("new"),delete:d,void:d,throw:d,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:I,typeof:I,instanceof:I,true:O,false:O,null:O,undefined:O,NaN:O,Infinity:O,this:e("this"),class:e("class"),super:e("atom"),yield:d,export:e("export"),import:e("import"),extends:d,await:d}})(),_=/[+\-*&%=<>!?|~^@]/,T=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function E(e){for(var r=!1,l,d=!1;(l=e.next())!=null;){if(!r){if(l=="/"&&!d)return;l=="["?d=!0:d&&l=="]"&&(d=!1)}r=!r&&l=="\\"}}var C,R;function N(e,r,l){return C=e,R=l,r}function B(e,r){var l=e.next();if(l=='"'||l=="'")return r.tokenize=V(l),r.tokenize(e,r);if(l=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return N("number","number");if(l=="."&&e.match(".."))return N("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(l))return N(l);if(l=="="&&e.eat(">"))return N("=>","operator");if(l=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return N("number","number");if(/\d/.test(l))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),N("number","number");if(l=="/")return e.eat("*")?(r.tokenize=F,F(e,r)):e.eat("/")?(e.skipToEnd(),N("comment","comment")):Or(e,r,1)?(E(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),N("regexp","string.special")):(e.eat("="),N("operator","operator",e.current()));if(l=="`")return r.tokenize=K,K(e,r);if(l=="#"&&e.peek()=="!")return e.skipToEnd(),N("meta","meta");if(l=="#"&&e.eatWhile(w))return N("variable","property");if(l=="<"&&e.match("!--")||l=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),N("comment","comment");if(_.test(l))return(l!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(l=="!"||l=="=")&&e.eat("="):/[<>*+\-|&?]/.test(l)&&(e.eat(l),l==">"&&e.eat(l))),l=="?"&&e.eat(".")?N("."):N("operator","operator",e.current());if(w.test(l)){e.eatWhile(w);var d=e.current();if(r.lastType!="."){if(v.propertyIsEnumerable(d)){var g=v[d];return N(g.type,g.style,d)}if(d=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return N("async","keyword",d)}return N("variable","variable",d)}}function V(e){return function(r,l){var d=!1,g;if(o&&r.peek()=="@"&&r.match(T))return l.tokenize=B,N("jsonld-keyword","meta");for(;(g=r.next())!=null&&!(g==e&&!d);)d=!d&&g=="\\";return d||(l.tokenize=B),N("string","string")}}function F(e,r){for(var l=!1,d;d=e.next();){if(d=="/"&&l){r.tokenize=B;break}l=d=="*"}return N("comment","comment")}function K(e,r){for(var l=!1,d;(d=e.next())!=null;){if(!l&&(d=="`"||d=="$"&&e.eat("{"))){r.tokenize=B;break}l=!l&&d=="\\"}return N("quasi","string.special",e.current())}var J="([{}])";function oe(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var l=e.string.indexOf("=>",e.start);if(!(l<0)){if(h){var d=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,l));d&&(l=d.index)}for(var g=0,I=!1,O=l-1;O>=0;--O){var Z=e.string.charAt(O),H=J.indexOf(Z);if(H>=0&&H<3){if(!g){++O;break}if(--g==0){Z=="("&&(I=!0);break}}else if(H>=3&&H<6)++g;else if(w.test(Z))I=!0;else if(/["'\/`]/.test(Z))for(;;--O){if(O==0)return;var we=e.string.charAt(O-1);if(we==Z&&e.string.charAt(O-2)!="\\"){O--;break}}else if(I&&!g){++O;break}}I&&!g&&(r.fatArrowAt=O)}}var fe={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function M(e,r,l,d,g,I){this.indented=e,this.column=r,this.type=l,this.prev=g,this.info=I,d!=null&&(this.align=d)}function f(e,r){for(var l=e.localVars;l;l=l.next)if(l.name==r)return!0;for(var d=e.context;d;d=d.prev)for(var l=d.vars;l;l=l.next)if(l.name==r)return!0}function s(e,r,l,d,g){var I=e.cc;for(a.state=e,a.stream=g,a.marked=null,a.cc=I,a.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var O=I.length?I.pop():c?A:P;if(O(l,d)){for(;I.length&&I[I.length-1].lex;)I.pop()();return a.marked?a.marked:l=="variable"&&f(e,d)?"variableName.local":r}}}var a={state:null,column:null,marked:null,cc:null};function u(){for(var e=arguments.length-1;e>=0;e--)a.cc.push(arguments[e])}function i(){return u.apply(null,arguments),!0}function k(e,r){for(var l=r;l;l=l.next)if(l.name==e)return!0;return!1}function p(e){var r=a.state;if(a.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var l=b(e,r.context);if(l!=null){r.context=l;return}}else if(!k(e,r.localVars)){r.localVars=new q(e,r.localVars);return}}n.globalVars&&!k(e,r.globalVars)&&(r.globalVars=new q(e,r.globalVars))}function b(e,r){if(r)if(r.block){var l=b(e,r.prev);return l?l==r.prev?r:new L(l,r.vars,!0):null}else return k(e,r.vars)?r:new L(r.prev,new q(e,r.vars),!1);else return null}function y(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function L(e,r,l){this.prev=e,this.vars=r,this.block=l}function q(e,r){this.name=e,this.next=r}var Ie=new q("this",new q("arguments",null));function ee(){a.state.context=new L(a.state.context,a.state.localVars,!1),a.state.localVars=Ie}function Ee(){a.state.context=new L(a.state.context,a.state.localVars,!0),a.state.localVars=null}ee.lex=Ee.lex=!0;function Q(){a.state.localVars=a.state.context.vars,a.state.context=a.state.context.prev}Q.lex=!0;function S(e,r){var l=function(){var d=a.state,g=d.indented;if(d.lexical.type=="stat")g=d.lexical.indented;else for(var I=d.lexical;I&&I.type==")"&&I.align;I=I.prev)g=I.indented;d.lexical=new M(g,a.stream.column(),e,null,d.lexical,r)};return l.lex=!0,l}function x(){var e=a.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}x.lex=!0;function z(e){function r(l){return l==e?i():e==";"||l=="}"||l==")"||l=="]"?u():i(r)}return r}function P(e,r){return e=="var"?i(S("vardef",r),He,z(";"),x):e=="keyword a"?i(S("form"),qe,P,x):e=="keyword b"?i(S("form"),P,x):e=="keyword d"?a.stream.match(/^\s*$/,!1)?i():i(S("stat"),he,z(";"),x):e=="debugger"?i(z(";")):e=="{"?i(S("}"),Ee,De,x,Q):e==";"?i():e=="if"?(a.state.lexical.info=="else"&&a.state.cc[a.state.cc.length-1]==x&&a.state.cc.pop()(),i(S("form"),qe,P,x,fn)):e=="function"?i(le):e=="for"?i(S("form"),Ee,sn,P,Q,x):e=="class"||h&&r=="interface"?(a.marked="keyword",i(S("form",e=="class"?e:r),pn,x)):e=="variable"?h&&r=="declare"?(a.marked="keyword",i(P)):h&&(r=="module"||r=="enum"||r=="type")&&a.stream.match(/^\s*\w/,!1)?(a.marked="keyword",r=="enum"?i(gn):r=="type"?i(dn,z("operator"),D,z(";")):i(S("form"),X,z("{"),S("}"),De,x,x)):h&&r=="namespace"?(a.marked="keyword",i(S("form"),A,P,x)):h&&r=="abstract"?(a.marked="keyword",i(P)):i(S("stat"),pr):e=="switch"?i(S("form"),qe,z("{"),S("}","switch"),Ee,De,x,x,Q):e=="case"?i(A,z(":")):e=="default"?i(z(":")):e=="catch"?i(S("form"),ee,ur,P,x,Q):e=="export"?i(S("stat"),zr,x):e=="import"?i(S("stat"),Ir,x):e=="async"?i(P):r=="@"?i(A,P):u(S("stat"),A,z(";"),x)}function ur(e){if(e=="(")return i(pe,z(")"))}function A(e,r){return on(e,r,!1)}function W(e,r){return on(e,r,!0)}function qe(e){return e!="("?u():i(S(")"),he,z(")"),x)}function on(e,r,l){if(a.state.fatArrowAt==a.stream.start){var d=l?ln:an;if(e=="(")return i(ee,S(")"),$(pe,")"),x,z("=>"),d,Q);if(e=="variable")return u(ee,X,z("=>"),d,Q)}var g=l?ke:se;return fe.hasOwnProperty(e)?i(g):e=="function"?i(le,g):e=="class"||h&&r=="interface"?(a.marked="keyword",i(S("form"),Tr,x)):e=="keyword c"||e=="async"?i(l?W:A):e=="("?i(S(")"),he,z(")"),x,g):e=="operator"||e=="spread"?i(l?W:A):e=="["?i(S("]"),Nr,x,g):e=="{"?be(Le,"}",null,g):e=="quasi"?u(Ne,g):e=="new"?i(fr(l)):i()}function he(e){return e.match(/[;\}\)\],]/)?u():u(A)}function se(e,r){return e==","?i(he):ke(e,r,!1)}function ke(e,r,l){var d=l==!1?se:ke,g=l==!1?A:W;if(e=="=>")return i(ee,l?ln:an,Q);if(e=="operator")return/\+\+|--/.test(r)||h&&r=="!"?i(d):h&&r=="<"&&a.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(S(">"),$(D,">"),x,d):r=="?"?i(A,z(":"),g):i(g);if(e=="quasi")return u(Ne,d);if(e!=";"){if(e=="(")return be(W,")","call",d);if(e==".")return i(hr,d);if(e=="[")return i(S("]"),he,z("]"),x,d);if(h&&r=="as")return a.marked="keyword",i(D,d);if(e=="regexp")return a.state.lastType=a.marked="operator",a.stream.backUp(a.stream.pos-a.stream.start-1),i(g)}}function Ne(e,r){return e!="quasi"?u():r.slice(r.length-2)!="${"?i(Ne):i(he,cr)}function cr(e){if(e=="}")return a.marked="string.special",a.state.tokenize=K,i(Ne)}function an(e){return oe(a.stream,a.state),u(e=="{"?P:A)}function ln(e){return oe(a.stream,a.state),u(e=="{"?P:W)}function fr(e){return function(r){return r=="."?i(e?dr:sr):r=="variable"&&h?i(xr,e?ke:se):u(e?W:A)}}function sr(e,r){if(r=="target")return a.marked="keyword",i(se)}function dr(e,r){if(r=="target")return a.marked="keyword",i(ke)}function pr(e){return e==":"?i(x,P):u(se,z(";"),x)}function hr(e){if(e=="variable")return a.marked="property",i()}function Le(e,r){if(e=="async")return a.marked="property",i(Le);if(e=="variable"||a.style=="keyword"){if(a.marked="property",r=="get"||r=="set")return i(kr);var l;return h&&a.state.fatArrowAt==a.stream.start&&(l=a.stream.match(/^\s*:\s*/,!1))&&(a.state.fatArrowAt=a.stream.pos+l[0].length),i(de)}else{if(e=="number"||e=="string")return a.marked=o?"property":a.style+" property",i(de);if(e=="jsonld-keyword")return i(de);if(h&&y(r))return a.marked="keyword",i(Le);if(e=="[")return i(A,ge,z("]"),de);if(e=="spread")return i(W,de);if(r=="*")return a.marked="keyword",i(Le);if(e==":")return u(de)}}function kr(e){return e!="variable"?u(de):(a.marked="property",i(le))}function de(e){if(e==":")return i(W);if(e=="(")return u(le)}function $(e,r,l){function d(g,I){if(l?l.indexOf(g)>-1:g==","){var O=a.state.lexical;return O.info=="call"&&(O.pos=(O.pos||0)+1),i(function(Z,H){return Z==r||H==r?u():u(e)},d)}return g==r||I==r?i():l&&l.indexOf(";")>-1?u(e):i(z(r))}return function(g,I){return g==r||I==r?i():u(e,d)}}function be(e,r,l){for(var d=3;d<arguments.length;d++)a.cc.push(arguments[d]);return i(S(r,l),$(e,r),x)}function De(e){return e=="}"?i():u(P,De)}function ge(e,r){if(h){if(e==":")return i(D);if(r=="?")return i(ge)}}function gr(e,r){if(h&&(e==":"||r=="in"))return i(D)}function un(e){if(h&&e==":")return a.stream.match(/^\s*\w+\s+is\b/,!1)?i(A,mr,D):i(D)}function mr(e,r){if(r=="is")return a.marked="keyword",i()}function D(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return a.marked="keyword",i(r=="typeof"?W:D);if(e=="variable"||r=="void")return a.marked="type",i(ne);if(r=="|"||r=="&")return i(D);if(e=="string"||e=="number"||e=="atom")return i(ne);if(e=="[")return i(S("]"),$(D,"]",","),x,ne);if(e=="{")return i(S("}"),We,x,ne);if(e=="(")return i($(Ge,")"),yr,ne);if(e=="<")return i($(D,">"),D);if(e=="quasi")return u(Ze,ne)}function yr(e){if(e=="=>")return i(D)}function We(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(We):u(xe,We)}function xe(e,r){if(e=="variable"||a.style=="keyword")return a.marked="property",i(xe);if(r=="?"||e=="number"||e=="string")return i(xe);if(e==":")return i(D);if(e=="[")return i(z("variable"),gr,z("]"),xe);if(e=="(")return u(ye,xe);if(!e.match(/[;\}\)\],]/))return i()}function Ze(e,r){return e!="quasi"?u():r.slice(r.length-2)!="${"?i(Ze):i(D,br)}function br(e){if(e=="}")return a.marked="string.special",a.state.tokenize=K,i(Ze)}function Ge(e,r){return e=="variable"&&a.stream.match(/^\s*[?:]/,!1)||r=="?"?i(Ge):e==":"?i(D):e=="spread"?i(Ge):u(D)}function ne(e,r){if(r=="<")return i(S(">"),$(D,">"),x,ne);if(r=="|"||e=="."||r=="&")return i(D);if(e=="[")return i(D,z("]"),ne);if(r=="extends"||r=="implements")return a.marked="keyword",i(D);if(r=="?")return i(D,z(":"),D)}function xr(e,r){if(r=="<")return i(S(">"),$(D,">"),x,ne)}function Oe(){return u(D,wr)}function wr(e,r){if(r=="=")return i(D)}function He(e,r){return r=="enum"?(a.marked="keyword",i(gn)):u(X,ge,ae,_r)}function X(e,r){if(h&&y(r))return a.marked="keyword",i(X);if(e=="variable")return p(r),i();if(e=="spread")return i(X);if(e=="[")return be(vr,"]");if(e=="{")return be(cn,"}")}function cn(e,r){return e=="variable"&&!a.stream.match(/^\s*:/,!1)?(p(r),i(ae)):(e=="variable"&&(a.marked="property"),e=="spread"?i(X):e=="}"?u():e=="["?i(A,z("]"),z(":"),cn):i(z(":"),X,ae))}function vr(){return u(X,ae)}function ae(e,r){if(r=="=")return i(W)}function _r(e){if(e==",")return i(He)}function fn(e,r){if(e=="keyword b"&&r=="else")return i(S("form","else"),P,x)}function sn(e,r){if(r=="await")return i(sn);if(e=="(")return i(S(")"),Sr,x)}function Sr(e){return e=="var"?i(He,me):e=="variable"?i(me):u(me)}function me(e,r){return e==")"?i():e==";"?i(me):r=="in"||r=="of"?(a.marked="keyword",i(A,me)):u(A,me)}function le(e,r){if(r=="*")return a.marked="keyword",i(le);if(e=="variable")return p(r),i(le);if(e=="(")return i(ee,S(")"),$(pe,")"),x,un,P,Q);if(h&&r=="<")return i(S(">"),$(Oe,">"),x,le)}function ye(e,r){if(r=="*")return a.marked="keyword",i(ye);if(e=="variable")return p(r),i(ye);if(e=="(")return i(ee,S(")"),$(pe,")"),x,un,Q);if(h&&r=="<")return i(S(">"),$(Oe,">"),x,ye)}function dn(e,r){if(e=="keyword"||e=="variable")return a.marked="type",i(dn);if(r=="<")return i(S(">"),$(Oe,">"),x)}function pe(e,r){return r=="@"&&i(A,pe),e=="spread"?i(pe):h&&y(r)?(a.marked="keyword",i(pe)):h&&e=="this"?i(ge,ae):u(X,ge,ae)}function Tr(e,r){return e=="variable"?pn(e,r):Ae(e,r)}function pn(e,r){if(e=="variable")return p(r),i(Ae)}function Ae(e,r){if(r=="<")return i(S(">"),$(Oe,">"),x,Ae);if(r=="extends"||r=="implements"||h&&e==",")return r=="implements"&&(a.marked="keyword"),i(h?D:A,Ae);if(e=="{")return i(S("}"),re,x)}function re(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||h&&y(r))&&a.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return a.marked="keyword",i(re);if(e=="variable"||a.style=="keyword")return a.marked="property",i(Fe,re);if(e=="number"||e=="string")return i(Fe,re);if(e=="[")return i(A,ge,z("]"),Fe,re);if(r=="*")return a.marked="keyword",i(re);if(h&&e=="(")return u(ye,re);if(e==";"||e==",")return i(re);if(e=="}")return i();if(r=="@")return i(A,re)}function Fe(e,r){if(r=="!"||r=="?")return i(Fe);if(e==":")return i(D,ae);if(r=="=")return i(W);var l=a.state.lexical.prev,d=l&&l.info=="interface";return u(d?ye:le)}function zr(e,r){return r=="*"?(a.marked="keyword",i(Je,z(";"))):r=="default"?(a.marked="keyword",i(A,z(";"))):e=="{"?i($(hn,"}"),Je,z(";")):u(P)}function hn(e,r){if(r=="as")return a.marked="keyword",i(z("variable"));if(e=="variable")return u(W,hn)}function Ir(e){return e=="string"?i():e=="("?u(A):e=="."?u(se):u(Me,kn,Je)}function Me(e,r){return e=="{"?be(Me,"}"):(e=="variable"&&p(r),r=="*"&&(a.marked="keyword"),i(Er))}function kn(e){if(e==",")return i(Me,kn)}function Er(e,r){if(r=="as")return a.marked="keyword",i(Me)}function Je(e,r){if(r=="from")return a.marked="keyword",i(A)}function Nr(e){return e=="]"?i():u($(W,"]"))}function gn(){return u(S("form"),X,z("{"),S("}"),$(Lr,"}"),x,x)}function Lr(){return u(X,ae)}function Dr(e,r){return e.lastType=="operator"||e.lastType==","||_.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function Or(e,r,l){return r.tokenize==B&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(l||0)))}return{name:n.name,startState:function(e){var r={tokenize:B,lastType:"sof",cc:[],lexical:new M(-e,0,"block",!1),localVars:n.localVars,context:n.localVars&&new L(null,null,!1),indented:0};return n.globalVars&&typeof n.globalVars=="object"&&(r.globalVars=n.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),oe(e,r)),r.tokenize!=F&&e.eatSpace())return null;var l=r.tokenize(e,r);return C=="comment"?l:(r.lastType=C=="operator"&&(R=="++"||R=="--")?"incdec":C,s(r,l,C,R,e))},indent:function(e,r,l){if(e.tokenize==F||e.tokenize==K)return null;if(e.tokenize!=B)return 0;var d=r&&r.charAt(0),g=e.lexical,I;if(!/^\s*else\b/.test(r))for(var O=e.cc.length-1;O>=0;--O){var Z=e.cc[O];if(Z==x)g=g.prev;else if(Z!=fn&&Z!=Q)break}for(;(g.type=="stat"||g.type=="form")&&(d=="}"||(I=e.cc[e.cc.length-1])&&(I==se||I==ke)&&!/^[,\.=+\-*:?[\(]/.test(r));)g=g.prev;t&&g.type==")"&&g.prev.type=="stat"&&(g=g.prev);var H=g.type,we=d==H;return H=="vardef"?g.indented+(e.lastType=="operator"||e.lastType==","?g.info.length+1:0):H=="form"&&d=="{"?g.indented:H=="form"?g.indented+l.unit:H=="stat"?g.indented+(Dr(e,r)?t||l.unit:0):g.info=="switch"&&!we&&n.doubleIndentSwitch!=!1?g.indented+(/^(?:case|default)\b/.test(r)?l.unit:2*l.unit):g.align?g.column+(we?0:1):g.indented+(we?0:l.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:c?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var ar=Ke({name:"javascript"}),pt=Ke({name:"json",json:!0}),ht=Ke({name:"json",jsonld:!0}),lr=Ke({name:"typescript",typescript:!0});var Jr={c:$n,cpp:Ue,cc:Ue,cxx:Ue,py:Qn,java:Un,cs:Vn,kt:qn,rs:er,go:or,js:ar,ts:lr},Qr=_n.define([{tag:[U.keyword,U.modifier,U.controlKeyword],color:"var(--blue)"},{tag:[U.string,U.character,U.regexp,U.number,U.bool],color:"var(--warm)"},{tag:[U.function(U.variableName),U.typeName,U.className,U.meta],color:"var(--accent)"},{tag:U.comment,color:"var(--quiet)",fontStyle:"italic"}]);function It(n,{source:t,path:o,onChange:c,onSave:h,line:w=1}){let v=new Qe,_=new Qe,T=Jr[o.split(".").pop()],E=t.replace(/\r\n?/g,`
`),C=Xe.create({doc:E,extensions:[v.of([]),_.of([]),xn(),wn(),bn(),In(),yn(),Dn(),Tn(),vn.of("    "),Xe.tabSize.of(4),T?zn.define(T):[],Sn(Qr),mn.of([...Nn,...En,...On,Ln]),je.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),je.updateListener.of(F=>{F.docChanged&&c(F.state.doc)})]}),R=new je({parent:n,state:C});if(w>1&&w<=C.doc.lines){let F=C.doc.line(w).to;R.dispatch({selection:{anchor:F},scrollIntoView:!0})}let N=0,B=0,V;return{doc:()=>R.state.doc,focus:()=>R.focus(),async vim(F){let K=++N,J=F?(await import("./cm-vim-AZZ6GN5G.js")).bindings(R,h):[];K===N&&R.dispatch({effects:v.reconfigure(J)})},async intelligence(F){let K=++B;if(V?.disconnect(),V=void 0,R.dispatch({effects:_.reconfigure([])}),!["manual","auto"].includes(F.mode))return;let{connect:J}=await import("./cm-intelligence-IT5NJHLO.js");K===B&&(V=J(R,F),R.dispatch({effects:_.reconfigure(V.extensions)}))},command(F){return V?.command(F)},destroy(){++N,++B,V?.disconnect(),R.destroy()}}}export{It as createView};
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
