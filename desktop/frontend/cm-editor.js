import{e as ar,f as lr}from"./cm-chunk-SGR2ANLZ.js";import{A as st,B as nr,C as ir,D as ve,E as or,b as Gt,c as it,d as Qt,g as Jt,p as Zt,q as Xt,s as Yt,t as er,u as tr,v as ot,w as $e,x as rr,y as at,z as lt}from"./cm-chunk-KVSTQHCX.js";import{Aa as Ht,D as Q,E as At,G as Ct,I as Ot,Q as Pt,R as Rt,S as jt,T as Ft,aa as w,ia as Kt,ja as Vt,k as zt,ka as Bt,l as nt,m as Ie,o as Lt,r as Ve,sa as $t,u as Mt,wa as Ut,xa as qt,y as Dt,ya as Wt,z as Be}from"./cm-chunk-AEF44JBX.js";function ft(t,n,o,c,l,d){this.indented=t,this.column=n,this.type=o,this.info=c,this.align=l,this.prev=d}function Ue(t,n,o,c){var l=t.indented;return t.context&&t.context.type=="statement"&&o!="statement"&&(l=t.context.indented),t.context=new ft(l,n,o,c,null,t.context)}function Ee(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function sr(t,n,o){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,o))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function ct(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function Y(t){var n=t.statementIndentUnit,o=t.dontAlignCalls,c=t.keywords||{},l=t.types||{},d=t.builtin||{},b=t.blockKeywords||{},z=t.defKeywords||{},O=t.atoms||{},M=t.hooks||{},j=t.multiLineStrings,F=t.indentStatements!==!1,L=t.indentSwitch!==!1,K=t.namespaceSeparator,ne=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,J=t.numberStart||/[\d\.]/,G=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,W=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,p=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,P=t.isReservedIdentifier||!1,T,V;function U(g,k){var S=g.next();if(M[S]){var y=M[S](g,k);if(y!==!1)return y}if(S=='"'||S=="'")return k.tokenize=s(S),k.tokenize(g,k);if(J.test(S)){if(g.backUp(1),g.match(G))return"number";g.next()}if(ne.test(S))return T=S,null;if(S=="/"){if(g.eat("*"))return k.tokenize=u,u(g,k);if(g.eat("/"))return g.skipToEnd(),"comment"}if(W.test(S)){for(;!g.match(/^\/[\/*]/,!1)&&g.eat(W););return"operator"}if(g.eatWhile(p),K)for(;g.match(K);)g.eatWhile(p);var N=g.current();return le(c,N)?(le(b,N)&&(T="newstatement"),le(z,N)&&(V=!0),"keyword"):le(l,N)?"type":le(d,N)||P&&P(N)?(le(b,N)&&(T="newstatement"),"builtin"):le(O,N)?"atom":"variable"}function s(g){return function(k,S){for(var y=!1,N,x=!1;(N=k.next())!=null;){if(N==g&&!y){x=!0;break}y=!y&&N=="\\"}return(x||!(y||j))&&(S.tokenize=null),"string"}}function u(g,k){for(var S=!1,y;y=g.next();){if(y=="/"&&S){k.tokenize=null;break}S=y=="*"}return"comment"}function i(g,k){t.typeFirstDefinitions&&g.eol()&&ct(k.context)&&(k.typeAtEndOfLine=sr(g,k,g.pos))}return{name:t.name,startState:function(g){return{tokenize:null,context:new ft(-g,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(g,k){var S=k.context;if(g.sol()&&(S.align==null&&(S.align=!1),k.indented=g.indentation(),k.startOfLine=!0),g.eatSpace())return i(g,k),null;T=V=null;var y=(k.tokenize||U)(g,k);if(y=="comment"||y=="meta")return y;if(S.align==null&&(S.align=!0),T==";"||T==":"||T==","&&g.match(/^\s*(?:\/\/.*)?$/,!1))for(;k.context.type=="statement";)Ee(k);else if(T=="{")Ue(k,g.column(),"}");else if(T=="[")Ue(k,g.column(),"]");else if(T=="(")Ue(k,g.column(),")");else if(T=="}"){for(;S.type=="statement";)S=Ee(k);for(S.type=="}"&&(S=Ee(k));S.type=="statement";)S=Ee(k)}else T==S.type?Ee(k):F&&((S.type=="}"||S.type=="top")&&T!=";"||S.type=="statement"&&T=="newstatement")&&Ue(k,g.column(),"statement",g.current());if(y=="variable"&&(k.prevToken=="def"||t.typeFirstDefinitions&&sr(g,k,g.start)&&ct(k.context)&&g.match(/^\s*\(/,!1))&&(y="def"),M.token){var N=M.token(g,k,y);N!==void 0&&(y=N)}return y=="def"&&t.styleDefs===!1&&(y="variable"),k.startOfLine=!1,k.prevToken=V?"def":y||T,i(g,k),y},indent:function(g,k,S){if(g.tokenize!=U&&g.tokenize!=null||g.typeAtEndOfLine&&ct(g.context))return null;var y=g.context,N=k&&k.charAt(0),x=N==y.type;if(y.type=="statement"&&N=="}"&&(y=y.prev),t.dontIndentStatements)for(;y.type=="statement"&&t.dontIndentStatements.test(y.info);)y=y.prev;if(M.indent){var B=M.indent(g,y,k,S.unit);if(typeof B=="number")return B}var D=y.prev&&y.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(N)){for(;y.type!="top"&&y.type!="}";)y=y.prev;return y.indented}return y.type=="statement"?y.indented+(N=="{"?0:n||S.unit):y.align&&(!o||y.type!=")")?y.column+(x?0:1):y.type==")"&&!x?y.indented+(n||S.unit):y.indented+(x?0:S.unit)+(!x&&D&&!/^(?:case|default)\b/.test(k)?S.unit:0)},languageData:{indentOnInput:L?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(c).concat(Object.keys(l)).concat(Object.keys(d)).concat(Object.keys(O)),...t.languageData}}}function h(t){for(var n={},o=t.split(" "),c=0;c<o.length;++c)n[o[c]]=!0;return n}function le(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var Le="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",fr="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",dr="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",pr="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",fn=h("int long char short double float unsigned signed void bool"),dn=h("SEL instancetype id Class Protocol BOOL");function Me(t){return le(fn,t)||/.+_t$/.test(t)}function mr(t){return Me(t)||le(dn,t)}var De="case do else for if switch while struct enum union",We="struct enum union";function fe(t,n){if(!n.startOfLine)return!1;for(var o,c=null;o=t.peek();){if(o=="\\"&&t.match(/^.$/)){c=fe;break}else if(o=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=c,"meta"}function He(t,n){return n.prevToken=="type"?"type":!1}function Ge(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function $(t){return t.eatWhile(/[\w\.']/),"number"}function ue(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var o=t.match(/^"([^\s\\()]{0,16})\(/);return o?(n.cpp11RawStringDelim=o[1],n.tokenize=ur,ur(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function hr(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function cr(t,n){for(var o;(o=t.next())!=null;)if(o=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function ur(t,n){var o=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),c=t.match(new RegExp(".*?\\)"+o+'"'));return c?n.tokenize=null:t.skipToEnd(),"string"}var gr=Y({name:"c",keywords:h(Le),types:Me,blockKeywords:h(De),defKeywords:h(We),typeFirstDefinitions:!0,atoms:h("NULL true false"),isReservedIdentifier:Ge,hooks:{"#":fe,"*":He}}),En=Y({name:"cpp",keywords:h(Le+" "+fr),types:Me,blockKeywords:h(De+" class try catch"),defKeywords:h(We+" class namespace"),typeFirstDefinitions:!0,atoms:h("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:Ge,hooks:{"#":fe,"*":He,u:ue,U:ue,L:ue,R:ue,0:$,1:$,2:$,3:$,4:$,5:$,6:$,7:$,8:$,9:$,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&hr(t.current()))return"def"}},namespaceSeparator:"::"}),zn=Y({name:"java",keywords:h("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:h("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:h("catch class do else finally for if switch try while"),defKeywords:h("class interface enum @interface"),typeFirstDefinitions:!0,atoms:h("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=kr,n.tokenize(t,n)):!1}}}),yr=Y({name:"csharp",keywords:h("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:h("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:h("catch class do else finally for foreach if struct switch try while"),defKeywords:h("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:h("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=cr,cr(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function kr(t,n){for(var o=!1;!t.eol();){if(!o&&t.match('"""')){n.tokenize=null;break}o=t.next()=="\\"&&!o}return"string"}function ze(t){return function(n,o){for(var c;c=n.next();)if(c=="*"&&n.eat("/"))if(t==1){o.tokenize=null;break}else return o.tokenize=ze(t-1),o.tokenize(n,o);else if(c=="/"&&n.eat("*"))return o.tokenize=ze(t+1),o.tokenize(n,o);return"comment"}}var Ln=Y({name:"scala",keywords:h("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:h("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:h("catch class enum do else finally for forSome if match switch try while"),defKeywords:h("class enum def object package trait type val var"),atoms:h("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=kr,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var o=n.context;return o.type=="}"&&o.align&&t.eat(">")?(n.context=new ft(o.indented,o.column,o.type,o.info,null,o.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=ze(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function pn(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!t&&!c&&n.match('"')){d=!0;break}if(t&&n.match('"""')){d=!0;break}l=n.next(),!c&&l=="$"&&n.match("{")&&n.skipTo("}"),c=!c&&l=="\\"&&!t}return(d||!t)&&(o.tokenize=null),"string"}}var br=Y({name:"kotlin",keywords:h("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:h("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:h("catch class do else finally for if where try while enum"),defKeywords:h("class val var object interface fun"),atoms:h("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=pn(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=ze(1),n.tokenize(t,n)):!1},indent:function(t,n,o,c){var l=o&&o.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&o=="")return t.indented;if(t.prevToken=="operator"&&o!="}"&&t.context.type!="}"||t.prevToken=="variable"&&l=="."||(t.prevToken=="}"||t.prevToken==")")&&l==".")return c*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(o||"").charAt(0)?0:c)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),Mn=Y({name:"shader",keywords:h("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:h("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:h("for while do if else struct"),builtin:h("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:h("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":fe}}),Dn=Y({name:"nesc",keywords:h(Le+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:Me,blockKeywords:h(De),atoms:h("null true false"),hooks:{"#":fe}}),An=Y({name:"objectivec",keywords:h(Le+" "+dr),types:mr,builtin:h(pr),blockKeywords:h(De+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:h(We+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:h("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ge,hooks:{"#":fe,"*":He}}),Cn=Y({name:"objectivecpp",keywords:h(Le+" "+dr+" "+fr),types:mr,builtin:h(pr),blockKeywords:h(De+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:h(We+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:h("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ge,hooks:{"#":fe,"*":He,u:ue,U:ue,L:ue,R:ue,0:$,1:$,2:$,3:$,4:$,5:$,6:$,7:$,8:$,9:$,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&hr(t.current()))return"def"}},namespaceSeparator:"::"}),On=Y({name:"squirrel",keywords:h("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:Me,blockKeywords:h("case catch class else for foreach if switch try while"),defKeywords:h("function local class"),typeFirstDefinitions:!0,atoms:h("true false null"),hooks:{"#":fe}}),qe=null;function wr(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!c&&n.match('"')&&(t=="single"||n.match('""'))){d=!0;break}if(!c&&n.match("``")){qe=wr(t),d=!0;break}l=n.next(),c=t=="single"&&!c&&l=="\\"}return d&&(o.tokenize=null),"string"}}var Pn=Y({name:"ceylon",keywords:h("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:h("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:h("class dynamic function interface module object package value"),builtin:h("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:h("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=wr(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!qe||!t.match("`")?!1:(n.tokenize=qe,qe=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,o){if((o=="variable"||o=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function mn(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function xr(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function hn(t){return t.interpolationStack?t.interpolationStack.length:0}function ut(t,n,o,c){var l=!1;if(n.eat(t))if(n.eat(t))l=!0;else return"string";function d(b,z){for(var O=!1;!b.eol();){if(!c&&!O&&b.peek()=="$")return mn(z),z.tokenize=gn,"string";var M=b.next();if(M==t&&!O&&(!l||b.match(t+t))){z.tokenize=null;break}O=!c&&!O&&M=="\\"}return"string"}return o.tokenize=d,d(n,o)}function gn(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=yn,null}function yn(t,n){return t.eatWhile(/[\w_]/),n.tokenize=xr(n),"variable"}var Rn=Y({name:"dart",keywords:h("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:h("try catch finally do else for if switch while"),builtin:h("void bool num int double dynamic var String Null Never"),atoms:h("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return ut("'",t,n,!1)},'"':function(t,n){return ut('"',t,n,!1)},r:function(t,n){var o=t.peek();return o=="'"||o=='"'?ut(t.next(),t,n,!0):!1},"}":function(t,n){return hn(n)>0?(n.tokenize=xr(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=ze(1),n.tokenize(t,n)):!1},token:function(t,n,o){if(o=="variable"){var c=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(c.test(t.current()))return"type"}}}});function Qe(t){var n=t.statementIndent,o=t.jsonld,c=t.json||o,l=t.typescript,d=t.wordCharacters||/[\w$\xa1-\uffff]/,b=(function(){function e(X){return{type:X,style:"keyword"}}var r=e("keyword a"),a=e("keyword b"),f=e("keyword c"),m=e("keyword d"),E=e("operator"),C={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:a,do:a,try:a,finally:a,return:m,break:m,continue:m,new:e("new"),delete:f,void:f,throw:f,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:E,typeof:E,instanceof:E,true:C,false:C,null:C,undefined:C,NaN:C,Infinity:C,this:e("this"),class:e("class"),super:e("atom"),yield:f,export:e("export"),import:e("import"),extends:f,await:f}})(),z=/[+\-*&%=<>!?|~^@]/,O=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function M(e){for(var r=!1,a,f=!1;(a=e.next())!=null;){if(!r){if(a=="/"&&!f)return;a=="["?f=!0:f&&a=="]"&&(f=!1)}r=!r&&a=="\\"}}var j,F;function L(e,r,a){return j=e,F=a,r}function K(e,r){var a=e.next();if(a=='"'||a=="'")return r.tokenize=ne(a),r.tokenize(e,r);if(a=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return L("number","number");if(a=="."&&e.match(".."))return L("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(a))return L(a);if(a=="="&&e.eat(">"))return L("=>","operator");if(a=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return L("number","number");if(/\d/.test(a))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),L("number","number");if(a=="/")return e.eat("*")?(r.tokenize=J,J(e,r)):e.eat("/")?(e.skipToEnd(),L("comment","comment")):un(e,r,1)?(M(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),L("regexp","string.special")):(e.eat("="),L("operator","operator",e.current()));if(a=="`")return r.tokenize=G,G(e,r);if(a=="#"&&e.peek()=="!")return e.skipToEnd(),L("meta","meta");if(a=="#"&&e.eatWhile(d))return L("variable","property");if(a=="<"&&e.match("!--")||a=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),L("comment","comment");if(z.test(a))return(a!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(a=="!"||a=="=")&&e.eat("="):/[<>*+\-|&?]/.test(a)&&(e.eat(a),a==">"&&e.eat(a))),a=="?"&&e.eat(".")?L("."):L("operator","operator",e.current());if(d.test(a)){e.eatWhile(d);var f=e.current();if(r.lastType!="."){if(b.propertyIsEnumerable(f)){var m=b[f];return L(m.type,m.style,f)}if(f=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return L("async","keyword",f)}return L("variable","variable",f)}}function ne(e){return function(r,a){var f=!1,m;if(o&&r.peek()=="@"&&r.match(O))return a.tokenize=K,L("jsonld-keyword","meta");for(;(m=r.next())!=null&&!(m==e&&!f);)f=!f&&m=="\\";return f||(a.tokenize=K),L("string","string")}}function J(e,r){for(var a=!1,f;f=e.next();){if(f=="/"&&a){r.tokenize=K;break}a=f=="*"}return L("comment","comment")}function G(e,r){for(var a=!1,f;(f=e.next())!=null;){if(!a&&(f=="`"||f=="$"&&e.eat("{"))){r.tokenize=K;break}a=!a&&f=="\\"}return L("quasi","string.special",e.current())}var W="([{}])";function p(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var a=e.string.indexOf("=>",e.start);if(!(a<0)){if(l){var f=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,a));f&&(a=f.index)}for(var m=0,E=!1,C=a-1;C>=0;--C){var X=e.string.charAt(C),ee=W.indexOf(X);if(ee>=0&&ee<3){if(!m){++C;break}if(--m==0){X=="("&&(E=!0);break}}else if(ee>=3&&ee<6)++m;else if(d.test(X))E=!0;else if(/["'\/`]/.test(X))for(;;--C){if(C==0)return;var Ne=e.string.charAt(C-1);if(Ne==X&&e.string.charAt(C-2)!="\\"){C--;break}}else if(E&&!m){++C;break}}E&&!m&&(r.fatArrowAt=C)}}var P={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function T(e,r,a,f,m,E){this.indented=e,this.column=r,this.type=a,this.prev=m,this.info=E,f!=null&&(this.align=f)}function V(e,r){for(var a=e.localVars;a;a=a.next)if(a.name==r)return!0;for(var f=e.context;f;f=f.prev)for(var a=f.vars;a;a=a.next)if(a.name==r)return!0}function U(e,r,a,f,m){var E=e.cc;for(s.state=e,s.stream=m,s.marked=null,s.cc=E,s.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var C=E.length?E.pop():c?R:q;if(C(a,f)){for(;E.length&&E[E.length-1].lex;)E.pop()();return s.marked?s.marked:a=="variable"&&V(e,f)?"variableName.local":r}}}var s={state:null,column:null,marked:null,cc:null};function u(){for(var e=arguments.length-1;e>=0;e--)s.cc.push(arguments[e])}function i(){return u.apply(null,arguments),!0}function g(e,r){for(var a=r;a;a=a.next)if(a.name==e)return!0;return!1}function k(e){var r=s.state;if(s.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var a=S(e,r.context);if(a!=null){r.context=a;return}}else if(!g(e,r.localVars)){r.localVars=new x(e,r.localVars);return}}t.globalVars&&!g(e,r.globalVars)&&(r.globalVars=new x(e,r.globalVars))}function S(e,r){if(r)if(r.block){var a=S(e,r.prev);return a?a==r.prev?r:new N(a,r.vars,!0):null}else return g(e,r.vars)?r:new N(r.prev,new x(e,r.vars),!1);else return null}function y(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function N(e,r,a){this.prev=e,this.vars=r,this.block=a}function x(e,r){this.name=e,this.next=r}var B=new x("this",new x("arguments",null));function D(){s.state.context=new N(s.state.context,s.state.localVars,!1),s.state.localVars=B}function pe(){s.state.context=new N(s.state.context,s.state.localVars,!0),s.state.localVars=null}D.lex=pe.lex=!0;function te(){s.state.localVars=s.state.context.vars,s.state.context=s.state.context.prev}te.lex=!0;function _(e,r){var a=function(){var f=s.state,m=f.indented;if(f.lexical.type=="stat")m=f.lexical.indented;else for(var E=f.lexical;E&&E.type==")"&&E.align;E=E.prev)m=E.indented;f.lexical=new T(m,s.stream.column(),e,null,f.lexical,r)};return a.lex=!0,a}function v(){var e=s.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}v.lex=!0;function I(e){function r(a){return a==e?i():e==";"||a=="}"||a==")"||a=="]"?u():i(r)}return r}function q(e,r){return e=="var"?i(_("vardef",r),tt,I(";"),v):e=="keyword a"?i(_("form"),Ze,q,v):e=="keyword b"?i(_("form"),q,v):e=="keyword d"?s.stream.match(/^\s*$/,!1)?i():i(_("stat"),ye,I(";"),v):e=="debugger"?i(I(";")):e=="{"?i(_("}"),pe,Pe,v,te):e==";"?i():e=="if"?(s.state.lexical.info=="else"&&s.state.cc[s.state.cc.length-1]==v&&s.state.cc.pop()(),i(_("form"),Ze,q,v,vt)):e=="function"?i(ce):e=="for"?i(_("form"),pe,St,q,te,v):e=="class"||l&&r=="interface"?(s.marked="keyword",i(_("form",e=="class"?e:r),Tt,v)):e=="variable"?l&&r=="declare"?(s.marked="keyword",i(q)):l&&(r=="module"||r=="enum"||r=="type")&&s.stream.match(/^\s*\w/,!1)?(s.marked="keyword",r=="enum"?i(Et):r=="type"?i(_t,I("operator"),A,I(";")):i(_("form"),re,I("{"),_("}"),Pe,v,v)):l&&r=="namespace"?(s.marked="keyword",i(_("form"),R,q,v)):l&&r=="abstract"?(s.marked="keyword",i(q)):i(_("stat"),Ur):e=="switch"?i(_("form"),Ze,I("{"),_("}","switch"),pe,Pe,v,v,te):e=="case"?i(R,I(":")):e=="default"?i(I(":")):e=="catch"?i(_("form"),D,Fr,q,v,te):e=="export"?i(_("stat"),nn,v):e=="import"?i(_("stat"),on,v):e=="async"?i(q):r=="@"?i(R,q):u(_("stat"),R,I(";"),v)}function Fr(e){if(e=="(")return i(ge,I(")"))}function R(e,r){return yt(e,r,!1)}function Z(e,r){return yt(e,r,!0)}function Ze(e){return e!="("?u():i(_(")"),ye,I(")"),v)}function yt(e,r,a){if(s.state.fatArrowAt==s.stream.start){var f=a?bt:kt;if(e=="(")return i(D,_(")"),H(ge,")"),v,I("=>"),f,te);if(e=="variable")return u(D,re,I("=>"),f,te)}var m=a?ke:me;return P.hasOwnProperty(e)?i(m):e=="function"?i(ce,m):e=="class"||l&&r=="interface"?(s.marked="keyword",i(_("form"),rn,v)):e=="keyword c"||e=="async"?i(a?Z:R):e=="("?i(_(")"),ye,I(")"),v,m):e=="operator"||e=="spread"?i(a?Z:R):e=="["?i(_("]"),ln,v,m):e=="{"?_e(Oe,"}",null,m):e=="quasi"?u(Ce,m):e=="new"?i(Vr(a)):i()}function ye(e){return e.match(/[;\}\)\],]/)?u():u(R)}function me(e,r){return e==","?i(ye):ke(e,r,!1)}function ke(e,r,a){var f=a==!1?me:ke,m=a==!1?R:Z;if(e=="=>")return i(D,a?bt:kt,te);if(e=="operator")return/\+\+|--/.test(r)||l&&r=="!"?i(f):l&&r=="<"&&s.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(_(">"),H(A,">"),v,f):r=="?"?i(R,I(":"),m):i(m);if(e=="quasi")return u(Ce,f);if(e!=";"){if(e=="(")return _e(Z,")","call",f);if(e==".")return i(qr,f);if(e=="[")return i(_("]"),ye,I("]"),v,f);if(l&&r=="as")return s.marked="keyword",i(A,f);if(e=="regexp")return s.state.lastType=s.marked="operator",s.stream.backUp(s.stream.pos-s.stream.start-1),i(m)}}function Ce(e,r){return e!="quasi"?u():r.slice(r.length-2)!="${"?i(Ce):i(ye,Kr)}function Kr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=G,i(Ce)}function kt(e){return p(s.stream,s.state),u(e=="{"?q:R)}function bt(e){return p(s.stream,s.state),u(e=="{"?q:Z)}function Vr(e){return function(r){return r=="."?i(e?$r:Br):r=="variable"&&l?i(Zr,e?ke:me):u(e?Z:R)}}function Br(e,r){if(r=="target")return s.marked="keyword",i(me)}function $r(e,r){if(r=="target")return s.marked="keyword",i(ke)}function Ur(e){return e==":"?i(v,q):u(me,I(";"),v)}function qr(e){if(e=="variable")return s.marked="property",i()}function Oe(e,r){if(e=="async")return s.marked="property",i(Oe);if(e=="variable"||s.style=="keyword"){if(s.marked="property",r=="get"||r=="set")return i(Wr);var a;return l&&s.state.fatArrowAt==s.stream.start&&(a=s.stream.match(/^\s*:\s*/,!1))&&(s.state.fatArrowAt=s.stream.pos+a[0].length),i(he)}else{if(e=="number"||e=="string")return s.marked=o?"property":s.style+" property",i(he);if(e=="jsonld-keyword")return i(he);if(l&&y(r))return s.marked="keyword",i(Oe);if(e=="[")return i(R,be,I("]"),he);if(e=="spread")return i(Z,he);if(r=="*")return s.marked="keyword",i(Oe);if(e==":")return u(he)}}function Wr(e){return e!="variable"?u(he):(s.marked="property",i(ce))}function he(e){if(e==":")return i(Z);if(e=="(")return u(ce)}function H(e,r,a){function f(m,E){if(a?a.indexOf(m)>-1:m==","){var C=s.state.lexical;return C.info=="call"&&(C.pos=(C.pos||0)+1),i(function(X,ee){return X==r||ee==r?u():u(e)},f)}return m==r||E==r?i():a&&a.indexOf(";")>-1?u(e):i(I(r))}return function(m,E){return m==r||E==r?i():u(e,f)}}function _e(e,r,a){for(var f=3;f<arguments.length;f++)s.cc.push(arguments[f]);return i(_(r,a),H(e,r),v)}function Pe(e){return e=="}"?i():u(q,Pe)}function be(e,r){if(l){if(e==":")return i(A);if(r=="?")return i(be)}}function Hr(e,r){if(l&&(e==":"||r=="in"))return i(A)}function wt(e){if(l&&e==":")return s.stream.match(/^\s*\w+\s+is\b/,!1)?i(R,Gr,A):i(A)}function Gr(e,r){if(r=="is")return s.marked="keyword",i()}function A(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return s.marked="keyword",i(r=="typeof"?Z:A);if(e=="variable"||r=="void")return s.marked="type",i(oe);if(r=="|"||r=="&")return i(A);if(e=="string"||e=="number"||e=="atom")return i(oe);if(e=="[")return i(_("]"),H(A,"]",","),v,oe);if(e=="{")return i(_("}"),Xe,v,oe);if(e=="(")return i(H(et,")"),Qr,oe);if(e=="<")return i(H(A,">"),A);if(e=="quasi")return u(Ye,oe)}function Qr(e){if(e=="=>")return i(A)}function Xe(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Xe):u(Te,Xe)}function Te(e,r){if(e=="variable"||s.style=="keyword")return s.marked="property",i(Te);if(r=="?"||e=="number"||e=="string")return i(Te);if(e==":")return i(A);if(e=="[")return i(I("variable"),Hr,I("]"),Te);if(e=="(")return u(xe,Te);if(!e.match(/[;\}\)\],]/))return i()}function Ye(e,r){return e!="quasi"?u():r.slice(r.length-2)!="${"?i(Ye):i(A,Jr)}function Jr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=G,i(Ye)}function et(e,r){return e=="variable"&&s.stream.match(/^\s*[?:]/,!1)||r=="?"?i(et):e==":"?i(A):e=="spread"?i(et):u(A)}function oe(e,r){if(r=="<")return i(_(">"),H(A,">"),v,oe);if(r=="|"||e=="."||r=="&")return i(A);if(e=="[")return i(A,I("]"),oe);if(r=="extends"||r=="implements")return s.marked="keyword",i(A);if(r=="?")return i(A,I(":"),A)}function Zr(e,r){if(r=="<")return i(_(">"),H(A,">"),v,oe)}function Re(){return u(A,Xr)}function Xr(e,r){if(r=="=")return i(A)}function tt(e,r){return r=="enum"?(s.marked="keyword",i(Et)):u(re,be,se,en)}function re(e,r){if(l&&y(r))return s.marked="keyword",i(re);if(e=="variable")return k(r),i();if(e=="spread")return i(re);if(e=="[")return _e(Yr,"]");if(e=="{")return _e(xt,"}")}function xt(e,r){return e=="variable"&&!s.stream.match(/^\s*:/,!1)?(k(r),i(se)):(e=="variable"&&(s.marked="property"),e=="spread"?i(re):e=="}"?u():e=="["?i(R,I("]"),I(":"),xt):i(I(":"),re,se))}function Yr(){return u(re,se)}function se(e,r){if(r=="=")return i(Z)}function en(e){if(e==",")return i(tt)}function vt(e,r){if(e=="keyword b"&&r=="else")return i(_("form","else"),q,v)}function St(e,r){if(r=="await")return i(St);if(e=="(")return i(_(")"),tn,v)}function tn(e){return e=="var"?i(tt,we):e=="variable"?i(we):u(we)}function we(e,r){return e==")"?i():e==";"?i(we):r=="in"||r=="of"?(s.marked="keyword",i(R,we)):u(R,we)}function ce(e,r){if(r=="*")return s.marked="keyword",i(ce);if(e=="variable")return k(r),i(ce);if(e=="(")return i(D,_(")"),H(ge,")"),v,wt,q,te);if(l&&r=="<")return i(_(">"),H(Re,">"),v,ce)}function xe(e,r){if(r=="*")return s.marked="keyword",i(xe);if(e=="variable")return k(r),i(xe);if(e=="(")return i(D,_(")"),H(ge,")"),v,wt,te);if(l&&r=="<")return i(_(">"),H(Re,">"),v,xe)}function _t(e,r){if(e=="keyword"||e=="variable")return s.marked="type",i(_t);if(r=="<")return i(_(">"),H(Re,">"),v)}function ge(e,r){return r=="@"&&i(R,ge),e=="spread"?i(ge):l&&y(r)?(s.marked="keyword",i(ge)):l&&e=="this"?i(be,se):u(re,be,se)}function rn(e,r){return e=="variable"?Tt(e,r):je(e,r)}function Tt(e,r){if(e=="variable")return k(r),i(je)}function je(e,r){if(r=="<")return i(_(">"),H(Re,">"),v,je);if(r=="extends"||r=="implements"||l&&e==",")return r=="implements"&&(s.marked="keyword"),i(l?A:R,je);if(e=="{")return i(_("}"),ae,v)}function ae(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||l&&y(r))&&s.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return s.marked="keyword",i(ae);if(e=="variable"||s.style=="keyword")return s.marked="property",i(Fe,ae);if(e=="number"||e=="string")return i(Fe,ae);if(e=="[")return i(R,be,I("]"),Fe,ae);if(r=="*")return s.marked="keyword",i(ae);if(l&&e=="(")return u(xe,ae);if(e==";"||e==",")return i(ae);if(e=="}")return i();if(r=="@")return i(R,ae)}function Fe(e,r){if(r=="!"||r=="?")return i(Fe);if(e==":")return i(A,se);if(r=="=")return i(Z);var a=s.state.lexical.prev,f=a&&a.info=="interface";return u(f?xe:ce)}function nn(e,r){return r=="*"?(s.marked="keyword",i(rt,I(";"))):r=="default"?(s.marked="keyword",i(R,I(";"))):e=="{"?i(H(Nt,"}"),rt,I(";")):u(q)}function Nt(e,r){if(r=="as")return s.marked="keyword",i(I("variable"));if(e=="variable")return u(Z,Nt)}function on(e){return e=="string"?i():e=="("?u(R):e=="."?u(me):u(Ke,It,rt)}function Ke(e,r){return e=="{"?_e(Ke,"}"):(e=="variable"&&k(r),r=="*"&&(s.marked="keyword"),i(an))}function It(e){if(e==",")return i(Ke,It)}function an(e,r){if(r=="as")return s.marked="keyword",i(Ke)}function rt(e,r){if(r=="from")return s.marked="keyword",i(R)}function ln(e){return e=="]"?i():u(H(Z,"]"))}function Et(){return u(_("form"),re,I("{"),_("}"),H(sn,"}"),v,v)}function sn(){return u(re,se)}function cn(e,r){return e.lastType=="operator"||e.lastType==","||z.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function un(e,r,a){return r.tokenize==K&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(a||0)))}return{name:t.name,startState:function(e){var r={tokenize:K,lastType:"sof",cc:[],lexical:new T(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new N(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),p(e,r)),r.tokenize!=J&&e.eatSpace())return null;var a=r.tokenize(e,r);return j=="comment"?a:(r.lastType=j=="operator"&&(F=="++"||F=="--")?"incdec":j,U(r,a,j,F,e))},indent:function(e,r,a){if(e.tokenize==J||e.tokenize==G)return null;if(e.tokenize!=K)return 0;var f=r&&r.charAt(0),m=e.lexical,E;if(!/^\s*else\b/.test(r))for(var C=e.cc.length-1;C>=0;--C){var X=e.cc[C];if(X==v)m=m.prev;else if(X!=vt&&X!=te)break}for(;(m.type=="stat"||m.type=="form")&&(f=="}"||(E=e.cc[e.cc.length-1])&&(E==me||E==ke)&&!/^[,\.=+\-*:?[\(]/.test(r));)m=m.prev;n&&m.type==")"&&m.prev.type=="stat"&&(m=m.prev);var ee=m.type,Ne=f==ee;return ee=="vardef"?m.indented+(e.lastType=="operator"||e.lastType==","?m.info.length+1:0):ee=="form"&&f=="{"?m.indented:ee=="form"?m.indented+a.unit:ee=="stat"?m.indented+(cn(e,r)?n||a.unit:0):m.info=="switch"&&!Ne&&t.doubleIndentSwitch!=!1?m.indented+(/^(?:case|default)\b/.test(r)?a.unit:2*a.unit):m.align?m.column+(Ne?0:1):m.indented+(Ne?0:a.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:c?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var Fn=Qe({name:"javascript"}),Kn=Qe({name:"json",json:!0}),Vn=Qe({name:"json",jsonld:!0}),vr=Qe({name:"typescript",typescript:!0});var dt=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g,Ae=new RegExp(dt.source.replace("[{}]","[{}()[\\]]"),"g");function Sr(t,n){return n?bn(t):kn(t)}function kn(t){for(let n of["solve","main"]){let o=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!o)continue;let c=o.index+o[0].length;dt.lastIndex=c;let l=1,d=-1,b;for(;l&&(b=dt.exec(t));)b[0]==="{"?l++:b[0]==="}"&&!--l&&(d=b.index);if(!(d<0))return _r(t,c,d)}return-1}function bn(t){for(let n of["solve","main"]){let o=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!o)continue;let c=o.index+o[0].length,l=c;for(let d of t.slice(c+1).split(`
`)){if(d.trim()&&d.length-d.trimStart().length<=o[1].length)break;l+=d.length+1}return _r(t,c,Math.min(l,t.length))}return-1}function _r(t,n,o){let c=n,l=-1,d=-1,b=t.slice(n,o).split(`
`);for(let z=0;z<b.length;z++){let O=b[z],M=c+O.length;(z&&z<b.length-1||z&&O.trim())&&(O.trim()?/^\s*(return\b|pass\s*$)/.test(O)||(l=c+O.trimEnd().length):O&&d<0&&(d=M)),c=M+1}return d>=0?d:l>=0?l:n}var Tr=Q.domEventHandlers({beforeinput(t,n){if(t.inputType!=="insertText"||!t.data||t.isComposing||n.composing||!t.cancelable||n.state.readOnly)return!1;t.preventDefault();let{from:o,to:c}=n.state.selection.main,l=()=>n.state.update(n.state.replaceSelection(t.data),{userEvent:"input.type",scrollIntoView:!0});return n.state.facet(Q.inputHandler).some(d=>d(n,o,c,t.data,l))||n.dispatch(l()),!0}});function wn(t,n){let o=[];Ae.lastIndex=0;for(let l;(l=Ae.exec(t))&&l.index<n;)l[0]==="{"||l[0]==="("||l[0]==="["?o.push(l):(l[0]==="}"||l[0]===")"||l[0]==="]")&&o.pop();let c=o.at(-1);return{at:c?c.index:-1,loose:!!(c&&c[0]!=="{")}}function xn(t){let n=0;Ae.lastIndex=0;for(let o;o=Ae.exec(t);)if(o[0]==="{")n++;else if(o[0]==="}"&&--n<0)return!1;return!n}var Nr=nt.high(Q.inputHandler.of((t,n,o,c)=>{if(c!=="}"||n!==o)return!1;let{doc:l}=t.state,d=l.lineAt(n);if(d.text.trim()||d.number===l.lines)return!1;let b=l.line(d.number+1),z=b.text.search(/\S/);return b.text[z]!=="}"||!xn(l.toString())?!1:(t.dispatch({changes:{from:d.from,to:b.from},selection:{anchor:d.from+z+1},scrollIntoView:!0,userEvent:"input.type"}),!0)})),vn=/^\s*(case\b|default\s*:|public\s*:|private\s*:|protected\s*:)/,Ir=Kt.of((t,n)=>{let{doc:o}=t.state,c=o.lineAt(n),l=/^\s*\}/.test(t.textAfterPos(n));if(!l){let M=t.lineAt(n,-1),j=M.from<n?M.text.slice(0,n-M.from):"";for(let F=c.number-1;!j.trim()&&F>0;F--)j=o.line(F).text;if(!/[;}]\s*(\/\/.*)?$/.test(j))return}let d=o.toString(),{at:b,loose:z}=wn(d,n);if(b<0||z)return;let O=o.lineAt(b);if(l)return t.lineIndent(O.from);for(let M=O.number+1;M<=o.lines&&o.line(M).from<n;M++){let j=o.line(M);if(j.text.trim())return vn.test(j.text)||/^\s*[#}]/.test(j.text)?void 0:t.lineIndent(j.from)}}),pt=new WeakMap,Er=nt.high(Q.inputHandler.of((t,n,o,c)=>{let l=pt.get(t);if(pt.delete(t),n!==o||c.length!==1)return!1;let d=l?.at===n?l.count:0;if(c===" ")return pt.set(t,{at:n+1,count:d+1}),!1;let b=t.state.doc.lineAt(n),z=n-b.from,O=Bt(t.state);return!d||d===z||d%O||/\S/.test(b.text.slice(0,z))||b.text.slice(0,z).includes("	")?!1:(t.dispatch({changes:{from:b.from,to:n,insert:" ".repeat(d)+c},selection:{anchor:b.from+d+1},scrollIntoView:!0,userEvent:"input.type"}),!0)}));var zr=/Mac/.test(navigator.platform),Lr=1e3,mt=!1,Mr=new WeakMap;function ht(t,n=!0){ir(t),Mr.get(t)?.(n)}function ie(t,n={},...o){let c=document.createElement(t);for(let[l,d]of Object.entries(n))l in c?c[l]=d:c.setAttribute(l,d);return c.append(...o),c}function Sn(t){let n=$e(t.state),o=(p,P,T)=>ie("input",{type:"text",placeholder:p,"aria-label":p,value:P,spellcheck:!1,autocomplete:"off",...T?{"main-field":"true"}:{}}),c=o("Find",n.search,!0),l=o("Replace with",n.replace),d=ie("output",{className:"cm-find-count","aria-live":"polite"}),b=(p,P,T)=>{let V=ie("button",{type:"button",title:P,"aria-label":P,"aria-pressed":String(T),className:"cm-find-flag"},p);return V.onclick=()=>{V.setAttribute("aria-pressed",String(V.getAttribute("aria-pressed")!=="true")),L()},V},z=b("Aa","Match case",n.caseSensitive),O=b("ab","Whole word",n.wholeWord),M=b(".*","Regular expression",n.regexp),j=p=>p.getAttribute("aria-pressed")==="true",F=(p,P,T)=>{let V=ie("button",{type:"button",title:P,"aria-label":P},p);return V.onclick=()=>{T(t),K()},V};function L(){let p=new tr({search:c.value,replace:l.value,caseSensitive:j(z),wholeWord:j(O),regexp:j(M)});p.eq($e(t.state))||t.dispatch({effects:ot.of(p)}),K()}function K(){let p=$e(t.state);if(W.classList.remove("cm-find-none"),!p.search)return d.textContent="",0;if(!p.valid)return d.textContent="Bad pattern",W.classList.add("cm-find-none"),0;let{from:P,to:T}=t.state.selection.main,V=p.getCursor(t.state),U=0,s=0;for(let u=V.next();!u.done&&U<Lr;u=V.next())U++,u.value.from===P&&u.value.to===T&&(s=U);return d.textContent=U?(s?s+" of ":"")+U+(U===Lr?"+":"")+(s?"":U===1?" match":" matches"):"No matches",W.classList.toggle("cm-find-none",!U),U}let ne=ie("button",{type:"button",className:"cm-find-more",title:zr?"Replace (\u2318\u2325F)":"Replace (Ctrl+H)","aria-label":"Show replace"},"\u203A"),J=ie("div",{className:"cm-find-row cm-find-second"},ie("span",{className:"cm-find-field"},l),F("Replace","Replace this match",st),F("Replace all","Replace every match",p=>{let P=K();P&&nr(p)&&p.dom.dispatchEvent(new CustomEvent("verd:replaced",{bubbles:!0,detail:{total:P,text:l.value}}))}));function G(p,P){mt=p,J.hidden=!p,ne.setAttribute("aria-expanded",String(p)),P&&(p?l:c).focus()}ne.onclick=()=>G(J.hidden,!0);let W=ie("div",{className:"cm-find",role:"search","aria-label":"Find and replace"},ie("div",{className:"cm-find-row"},ne,ie("span",{className:"cm-find-field"},c,z,O,M),d,F("\u2191","Previous match (Shift+Enter)",lt),F("\u2193","Next match (Enter)",at),F("\u2715","Close (Esc)",p=>{ve(p),p.focus()})),J);return G(mt),Mr.set(t,p=>G(!0,p)),c.oninput=l.oninput=L,W.onkeydown=p=>{if(zr?p.metaKey&&p.altKey&&p.code==="KeyF":p.ctrlKey&&p.key.toLowerCase()==="h")return p.preventDefault(),p.stopPropagation(),G(!0,!0);p.key==="Escape"?(p.preventDefault(),p.stopPropagation(),ve(t),t.focus()):p.key==="Tab"&&!p.shiftKey&&p.target===c&&mt?(p.preventDefault(),l.focus(),l.select()):p.key==="Enter"&&!p.ctrlKey&&!p.metaKey&&p.target.tagName==="INPUT"&&(p.preventDefault(),(p.target===l?st:p.shiftKey?lt:at)(t),K())},{dom:W,top:!0,mount(){c.select(),K()},update(p){(p.docChanged||p.selectionSet)&&K();for(let P of p.transactions)for(let T of P.effects)T.is(ot)&&T.value.search!==c.value&&(c.value=T.value.search,K())}}}var Dr=er({top:!0,createPanel:Sn});var Ar=Lt.define(),gt=class extends Dt{constructor(n,o){super(),this.severity=n,this.text=o}eq(n){return n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+this.severity,n.setAttribute("role","note"),n.textContent=this.text,n}},Je=class extends Pt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},_n={error:new Je("error"),warning:new Je("warning")},Tn=zt.define({create:()=>[],update(t,n){for(let o of n.effects)if(o.is(Ar))return o.value;return!n.docChanged||!t.length?t:t.filter(o=>{let c=n.startState.doc.lineAt(o.from);return!n.changes.touchesRange(c.from,c.to)}).map(o=>({...o,from:n.changes.mapPos(o.from,1)}))},provide:t=>[Q.decorations.compute([t],n=>{let o=[];for(let c of n.field(t)){let l=n.doc.lineAt(c.from);o.push(Be.line({class:"cm-diag-line cm-diag-"+c.severity}).range(l.from)),o.push(Be.widget({widget:new gt(c.severity,c.message),block:!0,side:1}).range(l.to))}return Be.set(o,!0)}),Rt.compute([t],n=>Mt.of(n.field(t).map(o=>_n[o.severity].range(o.from)),!0))]}),Cr=Tn;function Or(t,n){let o=new Map;for(let l of n){if(!(l.line>=1)||l.line>t.doc.lines)continue;let d=l.severity==="warning"?"warning":"error",b=o.get(l.line);b?.message.split(`
`).includes(String(l.message))||(b?(b.message.length<600&&(b.message+=`
`+l.message),d==="error"&&(b.severity=d)):o.set(l.line,{from:t.doc.line(l.line).from,severity:d,message:String(l.message),column:l.column}))}let c=[...o.values()].sort((l,d)=>l.from-d.from);return{effect:Ar.of(c),first:c.find(l=>l.severity==="error")||c[0]}}var Nn=new Set(["c","cpp","cc","cxx","h","hpp","java","cs","js","ts","kt","rs","go"]),Se=()=>import("./cm-cpp-B5LF5LBE.js"),Pr={c:Se,cpp:Se,cc:Se,cxx:Se,h:Se,hpp:Se,py:()=>import("./cm-python-2LRXFBYA.js"),java:()=>import("./cm-java-WCCP2WQB.js"),rs:()=>import("./cm-rust-35DFBMG6.js"),go:()=>import("./cm-go-EQQZ7DAU.js"),js:()=>import("./cm-javascript-4QZKJVJL.js")},Rr={c:gr,cs:yr,kt:br,ts:vr},de=(t,n,o)=>({tag:t,color:"var(--syn-"+n+")",...o}),In=Ut.define([de([w.keyword,w.modifier,w.controlKeyword,w.definitionKeyword,w.moduleKeyword,w.operatorKeyword,w.self],"kw"),de([w.typeName,w.className,w.namespace,w.standard(w.typeName)],"type"),de([w.function(w.variableName),w.function(w.propertyName),w.function(w.definition(w.variableName)),w.macroName,w.standard(w.variableName)],"fn"),de([w.string,w.character,w.special(w.string),w.regexp,w.escape],"str"),de([w.number,w.bool,w.null,w.atom],"num"),de([w.meta,w.processingInstruction,w.annotation],"meta"),de(w.comment,"com",{fontStyle:"italic"}),de([w.operator,w.definitionOperator,w.compareOperator,w.arithmeticOperator,w.logicOperator,w.updateOperator],"op"),{tag:[w.punctuation,w.separator,w.bracket],color:"var(--quiet)"},{tag:[w.variableName,w.propertyName],color:"var(--ink)"}]);function jr({wrap:t,relative:n,brackets:o=!0,indent:c="4"}){let l=c==="tab";return[jt(n?{formatNumber:(d,b)=>{if(d>b.doc.lines)return String(d);let z=b.doc.lineAt(b.selection.main.head).number;return String(d===z?d:Math.abs(d-z))}}:{}),t?Q.lineWrapping:[],o?[ar(),Nr]:[],Vt.of(l?"	":" ".repeat(Number(c))),Ve.tabSize.of(l?4:Number(c))]}function mi(t,{source:n,path:o,onChange:c,onSave:l,onPosition:d,onRun:b,onReview:z,onQuit:O,onMode:M,look:j={},line:F=1,left:L}){let K=new Ie,ne=new Ie,J=new Ie,G=new Ie,W=o.split(".").pop(),p=()=>Rr[W]?Ht.define(Rr[W]):[],P=n.replace(/\r\n?/g,`
`),T=[ne.of([]),J.of([]),K.of(jr(j)),Dr,Ft(),Ot(),Tr,Er,Nn.has(W)?Ir:[],Gt({minDepth:5e3}),Ct(),Yt(),Wt(),$t(),G.of(Pr[W]?[]:p()),qt(In),Cr,At.of([{key:"Escape",run:ve},...lr,...Zt,...Jt,...or,Xt,{key:"Mod-h",mac:"Mod-Alt-f",run:x=>(ht(x),!0)}]),Q.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),Q.updateListener.of(x=>{if(x.docChanged&&c(x.state.doc),x.docChanged||x.selectionSet){s(x.state);let B=x.view.scrollDOM,{head:D}=x.state.selection.main;B.scrollLeft&&(D-x.state.doc.lineAt(D).from+8)*x.view.defaultCharacterWidth<B.clientWidth-60&&requestAnimationFrame(()=>B.scrollLeft=0)}})],V=L?.state.doc===P,U=V?Ve.fromJSON(L.state,{extensions:T},{history:it}):Ve.create({doc:P,extensions:T});function s(x){if(!d)return;let B=x.selection.main.head,D=x.doc.lineAt(B);d(D.number,B-D.from+1)}let u=new Q({parent:t,state:U}),i=!1;Pr[W]?.().then(({grammar:x})=>{i||u.dispatch({effects:G.reconfigure(x())})},()=>{i||u.dispatch({effects:G.reconfigure(p())})});let g=F>1&&F<=U.doc.lines?U.doc.line(F).to:Sr(P,W==="py");V&&!(F>1)?requestAnimationFrame(()=>{i||(u.scrollDOM.scrollTop=L.top)}):g>=0&&u.dispatch({selection:{anchor:g},effects:Q.scrollIntoView(g,{y:"center"})}),s(u.state);let k=V&&L.steps||[],S=0,y=0,N;return{doc:()=>u.state.doc,focus:()=>u.focus(),look(x){u.dispatch({effects:K.reconfigure(jr(x))}),u.requestMeasure()},undo(){Qt(u)},leave:()=>({state:u.state.toJSON({history:it}),top:u.scrollDOM.scrollTop,steps:k}),type(x){u.dispatch(u.state.replaceSelection(x),{userEvent:"input.type",scrollIntoView:!0})},find(){rr(u.state)?(ve(u),u.focus()):ht(u,!1)},diagnostics(x){let{effect:B,first:D}=Or(u.state,x||[]);u.dispatch({effects:D?[B,Q.scrollIntoView(D.from,{y:"center"})]:B})},goto(x,B=1){if(!(x>=1)||x>u.state.doc.lines)return;let D=u.state.doc.line(x),pe=Math.min(D.to,D.from+Math.max(0,B-1));u.dispatch({selection:{anchor:pe},effects:Q.scrollIntoView(pe,{y:"center"})}),u.focus()},async vim(x){let B=++S,D=x&&await import("./cm-vim-KP6OQPI6.js");B===S&&(u.dispatch({effects:ne.reconfigure(D?D.bindings(u,{save:l,run:b,submit:z,quit:O},k):[])}),D&&D.watch(u,M||(()=>{})))},async intelligence(x){let B=++y;if(N?.disconnect(),N=void 0,u.dispatch({effects:J.reconfigure([])}),!["manual","auto"].includes(x.mode))return;let{connect:D}=await import("./cm-intelligence-ZMAFINVV.js");B===y&&(N=D(u,x),u.dispatch({effects:J.reconfigure(N.extensions)}))},command(x){return N?.command(x)},destroy(){i=!0,++S,++y,N?.disconnect(),u.destroy()}}}export{mi as createView};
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
