import{e as Jt,f as Zt}from"./cm-chunk-3QCH25ML.js";import{A as Qt,B as Te,C as Ht,b as Ft,e as Kt,n as Bt,o as Vt,q as $t,r as Ut,s as qt,t as rt,u as Be,v as Wt,w as nt,x as it,y as ot,z as Gt}from"./cm-chunk-VJIGS5SJ.js";import{D as ee,E as Nt,G as It,I as Et,Q as zt,R as Lt,S as Dt,T as Mt,aa as b,ia as Ct,k as xt,m as Se,o as _t,r as tt,ra as At,u as St,va as Ot,wa as jt,xa as Pt,y as Tt,z as Ke,za as Rt}from"./cm-chunk-DAKL345F.js";function ct(t,n,a,s,c,k){this.indented=t,this.column=n,this.type=a,this.info=s,this.align=c,this.prev=k}function Ve(t,n,a,s){var c=t.indented;return t.context&&t.context.type=="statement"&&a!="statement"&&(c=t.context.indented),t.context=new ct(c,n,a,s,null,t.context)}function Ne(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function Xt(t,n,a){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,a))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function at(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function J(t){var n=t.statementIndentUnit,a=t.dontAlignCalls,s=t.keywords||{},c=t.types||{},k=t.builtin||{},S=t.blockKeywords||{},A=t.defKeywords||{},O=t.atoms||{},F=t.hooks||{},q=t.multiLineStrings,U=t.indentStatements!==!1,I=t.indentSwitch!==!1,j=t.namespaceSeparator,W=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,v=t.numberStart||/[\d\.]/,M=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,K=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,P=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,V=t.isReservedIdentifier||!1,D,_;function ae(m,f){var y=m.next();if(F[y]){var d=F[y](m,f);if(d!==!1)return d}if(y=='"'||y=="'")return f.tokenize=l(y),f.tokenize(m,f);if(v.test(y)){if(m.backUp(1),m.match(M))return"number";m.next()}if(W.test(y))return D=y,null;if(y=="/"){if(m.eat("*"))return f.tokenize=g,g(m,f);if(m.eat("/"))return m.skipToEnd(),"comment"}if(K.test(y)){for(;!m.match(/^\/[\/*]/,!1)&&m.eat(K););return"operator"}if(m.eatWhile(P),j)for(;m.match(j);)m.eatWhile(P);var E=m.current();return ie(s,E)?(ie(S,E)&&(D="newstatement"),ie(A,E)&&(_=!0),"keyword"):ie(c,E)?"type":ie(k,E)||V&&V(E)?(ie(S,E)&&(D="newstatement"),"builtin"):ie(O,E)?"atom":"variable"}function l(m){return function(f,y){for(var d=!1,E,G=!1;(E=f.next())!=null;){if(E==m&&!d){G=!0;break}d=!d&&E=="\\"}return(G||!(d||q))&&(y.tokenize=null),"string"}}function g(m,f){for(var y=!1,d;d=m.next();){if(d=="/"&&y){f.tokenize=null;break}y=d=="*"}return"comment"}function i(m,f){t.typeFirstDefinitions&&m.eol()&&at(f.context)&&(f.typeAtEndOfLine=Xt(m,f,m.pos))}return{name:t.name,startState:function(m){return{tokenize:null,context:new ct(-m,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(m,f){var y=f.context;if(m.sol()&&(y.align==null&&(y.align=!1),f.indented=m.indentation(),f.startOfLine=!0),m.eatSpace())return i(m,f),null;D=_=null;var d=(f.tokenize||ae)(m,f);if(d=="comment"||d=="meta")return d;if(y.align==null&&(y.align=!0),D==";"||D==":"||D==","&&m.match(/^\s*(?:\/\/.*)?$/,!1))for(;f.context.type=="statement";)Ne(f);else if(D=="{")Ve(f,m.column(),"}");else if(D=="[")Ve(f,m.column(),"]");else if(D=="(")Ve(f,m.column(),")");else if(D=="}"){for(;y.type=="statement";)y=Ne(f);for(y.type=="}"&&(y=Ne(f));y.type=="statement";)y=Ne(f)}else D==y.type?Ne(f):U&&((y.type=="}"||y.type=="top")&&D!=";"||y.type=="statement"&&D=="newstatement")&&Ve(f,m.column(),"statement",m.current());if(d=="variable"&&(f.prevToken=="def"||t.typeFirstDefinitions&&Xt(m,f,m.start)&&at(f.context)&&m.match(/^\s*\(/,!1))&&(d="def"),F.token){var E=F.token(m,f,d);E!==void 0&&(d=E)}return d=="def"&&t.styleDefs===!1&&(d="variable"),f.startOfLine=!1,f.prevToken=_?"def":d||D,i(m,f),d},indent:function(m,f,y){if(m.tokenize!=ae&&m.tokenize!=null||m.typeAtEndOfLine&&at(m.context))return null;var d=m.context,E=f&&f.charAt(0),G=E==d.type;if(d.type=="statement"&&E=="}"&&(d=d.prev),t.dontIndentStatements)for(;d.type=="statement"&&t.dontIndentStatements.test(d.info);)d=d.prev;if(F.indent){var De=F.indent(m,d,f,y.unit);if(typeof De=="number")return De}var te=d.prev&&d.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(E)){for(;d.type!="top"&&d.type!="}";)d=d.prev;return d.indented}return d.type=="statement"?d.indented+(E=="{"?0:n||y.unit):d.align&&(!a||d.type!=")")?d.column+(G?0:1):d.type==")"&&!G?d.indented+(n||y.unit):d.indented+(G?0:y.unit)+(!G&&te&&!/^(?:case|default)\b/.test(f)?y.unit:0)},languageData:{indentOnInput:I?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(s).concat(Object.keys(c)).concat(Object.keys(k)).concat(Object.keys(O)),...t.languageData}}}function h(t){for(var n={},a=t.split(" "),s=0;s<a.length;++s)n[a[s]]=!0;return n}function ie(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var Ee="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",tr="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",rr="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",nr="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",Hr=h("int long char short double float unsigned signed void bool"),Jr=h("SEL instancetype id Class Protocol BOOL");function ze(t){return ie(Hr,t)||/.+_t$/.test(t)}function ir(t){return ze(t)||ie(Jr,t)}var Le="case do else for if switch while struct enum union",Ue="struct enum union";function ue(t,n){if(!n.startOfLine)return!1;for(var a,s=null;a=t.peek();){if(a=="\\"&&t.match(/^.$/)){s=ue;break}else if(a=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=s,"meta"}function qe(t,n){return n.prevToken=="type"?"type":!1}function We(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function R(t){return t.eatWhile(/[\w\.']/),"number"}function se(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var a=t.match(/^"([^\s\\()]{0,16})\(/);return a?(n.cpp11RawStringDelim=a[1],n.tokenize=er,er(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function or(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function Yt(t,n){for(var a;(a=t.next())!=null;)if(a=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function er(t,n){var a=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),s=t.match(new RegExp(".*?\\)"+a+'"'));return s?n.tokenize=null:t.skipToEnd(),"string"}var ar=J({name:"c",keywords:h(Ee),types:ze,blockKeywords:h(Le),defKeywords:h(Ue),typeFirstDefinitions:!0,atoms:h("NULL true false"),isReservedIdentifier:We,hooks:{"#":ue,"*":qe}}),sn=J({name:"cpp",keywords:h(Ee+" "+tr),types:ze,blockKeywords:h(Le+" class try catch"),defKeywords:h(Ue+" class namespace"),typeFirstDefinitions:!0,atoms:h("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:We,hooks:{"#":ue,"*":qe,u:se,U:se,L:se,R:se,0:R,1:R,2:R,3:R,4:R,5:R,6:R,7:R,8:R,9:R,token:function(t,n,a){if(a=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&or(t.current()))return"def"}},namespaceSeparator:"::"}),un=J({name:"java",keywords:h("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:h("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:h("catch class do else finally for if switch try while"),defKeywords:h("class interface enum @interface"),typeFirstDefinitions:!0,atoms:h("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=cr,n.tokenize(t,n)):!1}}}),lr=J({name:"csharp",keywords:h("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:h("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:h("catch class do else finally for foreach if struct switch try while"),defKeywords:h("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:h("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=Yt,Yt(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function cr(t,n){for(var a=!1;!t.eol();){if(!a&&t.match('"""')){n.tokenize=null;break}a=t.next()=="\\"&&!a}return"string"}function Ie(t){return function(n,a){for(var s;s=n.next();)if(s=="*"&&n.eat("/"))if(t==1){a.tokenize=null;break}else return a.tokenize=Ie(t-1),a.tokenize(n,a);else if(s=="/"&&n.eat("*"))return a.tokenize=Ie(t+1),a.tokenize(n,a);return"comment"}}var fn=J({name:"scala",keywords:h("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:h("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:h("catch class enum do else finally for forSome if match switch try while"),defKeywords:h("class enum def object package trait type val var"),atoms:h("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=cr,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var a=n.context;return a.type=="}"&&a.align&&t.eat(">")?(n.context=new ct(a.indented,a.column,a.type,a.info,null,a.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Ie(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function Zr(t){return function(n,a){for(var s=!1,c,k=!1;!n.eol();){if(!t&&!s&&n.match('"')){k=!0;break}if(t&&n.match('"""')){k=!0;break}c=n.next(),!s&&c=="$"&&n.match("{")&&n.skipTo("}"),s=!s&&c=="\\"&&!t}return(k||!t)&&(a.tokenize=null),"string"}}var sr=J({name:"kotlin",keywords:h("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:h("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:h("catch class do else finally for if where try while enum"),defKeywords:h("class val var object interface fun"),atoms:h("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=Zr(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=Ie(1),n.tokenize(t,n)):!1},indent:function(t,n,a,s){var c=a&&a.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&a=="")return t.indented;if(t.prevToken=="operator"&&a!="}"&&t.context.type!="}"||t.prevToken=="variable"&&c=="."||(t.prevToken=="}"||t.prevToken==")")&&c==".")return s*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(a||"").charAt(0)?0:s)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),dn=J({name:"shader",keywords:h("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:h("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:h("for while do if else struct"),builtin:h("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:h("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":ue}}),pn=J({name:"nesc",keywords:h(Ee+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:ze,blockKeywords:h(Le),atoms:h("null true false"),hooks:{"#":ue}}),mn=J({name:"objectivec",keywords:h(Ee+" "+rr),types:ir,builtin:h(nr),blockKeywords:h(Le+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:h(Ue+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:h("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:We,hooks:{"#":ue,"*":qe}}),hn=J({name:"objectivecpp",keywords:h(Ee+" "+rr+" "+tr),types:ir,builtin:h(nr),blockKeywords:h(Le+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:h(Ue+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:h("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:We,hooks:{"#":ue,"*":qe,u:se,U:se,L:se,R:se,0:R,1:R,2:R,3:R,4:R,5:R,6:R,7:R,8:R,9:R,token:function(t,n,a){if(a=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&or(t.current()))return"def"}},namespaceSeparator:"::"}),kn=J({name:"squirrel",keywords:h("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:ze,blockKeywords:h("case catch class else for foreach if switch try while"),defKeywords:h("function local class"),typeFirstDefinitions:!0,atoms:h("true false null"),hooks:{"#":ue}}),$e=null;function ur(t){return function(n,a){for(var s=!1,c,k=!1;!n.eol();){if(!s&&n.match('"')&&(t=="single"||n.match('""'))){k=!0;break}if(!s&&n.match("``")){$e=ur(t),k=!0;break}c=n.next(),s=t=="single"&&!s&&c=="\\"}return k&&(a.tokenize=null),"string"}}var gn=J({name:"ceylon",keywords:h("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:h("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:h("class dynamic function interface module object package value"),builtin:h("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:h("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=ur(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!$e||!t.match("`")?!1:(n.tokenize=$e,$e=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,a){if((a=="variable"||a=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function Xr(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function fr(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function Yr(t){return t.interpolationStack?t.interpolationStack.length:0}function lt(t,n,a,s){var c=!1;if(n.eat(t))if(n.eat(t))c=!0;else return"string";function k(S,A){for(var O=!1;!S.eol();){if(!s&&!O&&S.peek()=="$")return Xr(A),A.tokenize=en,"string";var F=S.next();if(F==t&&!O&&(!c||S.match(t+t))){A.tokenize=null;break}O=!s&&!O&&F=="\\"}return"string"}return a.tokenize=k,k(n,a)}function en(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=tn,null}function tn(t,n){return t.eatWhile(/[\w_]/),n.tokenize=fr(n),"variable"}var yn=J({name:"dart",keywords:h("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:h("try catch finally do else for if switch while"),builtin:h("void bool num int double dynamic var String Null Never"),atoms:h("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return lt("'",t,n,!1)},'"':function(t,n){return lt('"',t,n,!1)},r:function(t,n){var a=t.peek();return a=="'"||a=='"'?lt(t.next(),t,n,!0):!1},"}":function(t,n){return Yr(n)>0?(n.tokenize=fr(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=Ie(1),n.tokenize(t,n)):!1},token:function(t,n,a){if(a=="variable"){var s=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(s.test(t.current()))return"type"}}}});function Ge(t){var n=t.statementIndent,a=t.jsonld,s=t.json||a,c=t.typescript,k=t.wordCharacters||/[\w$\xa1-\uffff]/,S=(function(){function e(H){return{type:H,style:"keyword"}}var r=e("keyword a"),o=e("keyword b"),u=e("keyword c"),p=e("keyword d"),N=e("operator"),L={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:o,do:o,try:o,finally:o,return:p,break:p,continue:p,new:e("new"),delete:u,void:u,throw:u,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:N,typeof:N,instanceof:N,true:L,false:L,null:L,undefined:L,NaN:L,Infinity:L,this:e("this"),class:e("class"),super:e("atom"),yield:u,export:e("export"),import:e("import"),extends:u,await:u}})(),A=/[+\-*&%=<>!?|~^@]/,O=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function F(e){for(var r=!1,o,u=!1;(o=e.next())!=null;){if(!r){if(o=="/"&&!u)return;o=="["?u=!0:u&&o=="]"&&(u=!1)}r=!r&&o=="\\"}}var q,U;function I(e,r,o){return q=e,U=o,r}function j(e,r){var o=e.next();if(o=='"'||o=="'")return r.tokenize=W(o),r.tokenize(e,r);if(o=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return I("number","number");if(o=="."&&e.match(".."))return I("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(o))return I(o);if(o=="="&&e.eat(">"))return I("=>","operator");if(o=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return I("number","number");if(/\d/.test(o))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),I("number","number");if(o=="/")return e.eat("*")?(r.tokenize=v,v(e,r)):e.eat("/")?(e.skipToEnd(),I("comment","comment")):Qr(e,r,1)?(F(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),I("regexp","string.special")):(e.eat("="),I("operator","operator",e.current()));if(o=="`")return r.tokenize=M,M(e,r);if(o=="#"&&e.peek()=="!")return e.skipToEnd(),I("meta","meta");if(o=="#"&&e.eatWhile(k))return I("variable","property");if(o=="<"&&e.match("!--")||o=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),I("comment","comment");if(A.test(o))return(o!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(o=="!"||o=="=")&&e.eat("="):/[<>*+\-|&?]/.test(o)&&(e.eat(o),o==">"&&e.eat(o))),o=="?"&&e.eat(".")?I("."):I("operator","operator",e.current());if(k.test(o)){e.eatWhile(k);var u=e.current();if(r.lastType!="."){if(S.propertyIsEnumerable(u)){var p=S[u];return I(p.type,p.style,u)}if(u=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return I("async","keyword",u)}return I("variable","variable",u)}}function W(e){return function(r,o){var u=!1,p;if(a&&r.peek()=="@"&&r.match(O))return o.tokenize=j,I("jsonld-keyword","meta");for(;(p=r.next())!=null&&!(p==e&&!u);)u=!u&&p=="\\";return u||(o.tokenize=j),I("string","string")}}function v(e,r){for(var o=!1,u;u=e.next();){if(u=="/"&&o){r.tokenize=j;break}o=u=="*"}return I("comment","comment")}function M(e,r){for(var o=!1,u;(u=e.next())!=null;){if(!o&&(u=="`"||u=="$"&&e.eat("{"))){r.tokenize=j;break}o=!o&&u=="\\"}return I("quasi","string.special",e.current())}var K="([{}])";function P(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var o=e.string.indexOf("=>",e.start);if(!(o<0)){if(c){var u=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,o));u&&(o=u.index)}for(var p=0,N=!1,L=o-1;L>=0;--L){var H=e.string.charAt(L),Z=K.indexOf(H);if(Z>=0&&Z<3){if(!p){++L;break}if(--p==0){H=="("&&(N=!0);break}}else if(Z>=3&&Z<6)++p;else if(k.test(H))N=!0;else if(/["'\/`]/.test(H))for(;;--L){if(L==0)return;var _e=e.string.charAt(L-1);if(_e==H&&e.string.charAt(L-2)!="\\"){L--;break}}else if(N&&!p){++L;break}}N&&!p&&(r.fatArrowAt=L)}}var V={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function D(e,r,o,u,p,N){this.indented=e,this.column=r,this.type=o,this.prev=p,this.info=N,u!=null&&(this.align=u)}function _(e,r){for(var o=e.localVars;o;o=o.next)if(o.name==r)return!0;for(var u=e.context;u;u=u.prev)for(var o=u.vars;o;o=o.next)if(o.name==r)return!0}function ae(e,r,o,u,p){var N=e.cc;for(l.state=e,l.stream=p,l.marked=null,l.cc=N,l.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var L=N.length?N.pop():s?C:B;if(L(o,u)){for(;N.length&&N[N.length-1].lex;)N.pop()();return l.marked?l.marked:o=="variable"&&_(e,u)?"variableName.local":r}}}var l={state:null,column:null,marked:null,cc:null};function g(){for(var e=arguments.length-1;e>=0;e--)l.cc.push(arguments[e])}function i(){return g.apply(null,arguments),!0}function m(e,r){for(var o=r;o;o=o.next)if(o.name==e)return!0;return!1}function f(e){var r=l.state;if(l.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var o=y(e,r.context);if(o!=null){r.context=o;return}}else if(!m(e,r.localVars)){r.localVars=new G(e,r.localVars);return}}t.globalVars&&!m(e,r.globalVars)&&(r.globalVars=new G(e,r.globalVars))}function y(e,r){if(r)if(r.block){var o=y(e,r.prev);return o?o==r.prev?r:new E(o,r.vars,!0):null}else return m(e,r.vars)?r:new E(r.prev,new G(e,r.vars),!1);else return null}function d(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function E(e,r,o){this.prev=e,this.vars=r,this.block=o}function G(e,r){this.name=e,this.next=r}var De=new G("this",new G("arguments",null));function te(){l.state.context=new E(l.state.context,l.state.localVars,!1),l.state.localVars=De}function Me(){l.state.context=new E(l.state.context,l.state.localVars,!0),l.state.localVars=null}te.lex=Me.lex=!0;function X(){l.state.localVars=l.state.context.vars,l.state.context=l.state.context.prev}X.lex=!0;function x(e,r){var o=function(){var u=l.state,p=u.indented;if(u.lexical.type=="stat")p=u.lexical.indented;else for(var N=u.lexical;N&&N.type==")"&&N.align;N=N.prev)p=N.indented;u.lexical=new D(p,l.stream.column(),e,null,u.lexical,r)};return o.lex=!0,o}function w(){var e=l.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}w.lex=!0;function T(e){function r(o){return o==e?i():e==";"||o=="}"||o==")"||o=="]"?g():i(r)}return r}function B(e,r){return e=="var"?i(x("vardef",r),Ye,T(";"),w):e=="keyword a"?i(x("form"),He,B,w):e=="keyword b"?i(x("form"),B,w):e=="keyword d"?l.stream.match(/^\s*$/,!1)?i():i(x("stat"),he,T(";"),w):e=="debugger"?i(T(";")):e=="{"?i(x("}"),Me,Oe,w,X):e==";"?i():e=="if"?(l.state.lexical.info=="else"&&l.state.cc[l.state.cc.length-1]==w&&l.state.cc.pop()(),i(x("form"),He,B,w,ht)):e=="function"?i(ce):e=="for"?i(x("form"),Me,kt,B,X,w):e=="class"||c&&r=="interface"?(l.marked="keyword",i(x("form",e=="class"?e:r),yt,w)):e=="variable"?c&&r=="declare"?(l.marked="keyword",i(B)):c&&(r=="module"||r=="enum"||r=="type")&&l.stream.match(/^\s*\w/,!1)?(l.marked="keyword",r=="enum"?i(vt):r=="type"?i(gt,T("operator"),z,T(";")):i(x("form"),Y,T("{"),x("}"),Oe,w,w)):c&&r=="namespace"?(l.marked="keyword",i(x("form"),C,B,w)):c&&r=="abstract"?(l.marked="keyword",i(B)):i(x("stat"),zr):e=="switch"?i(x("form"),He,T("{"),x("}","switch"),Me,Oe,w,w,X):e=="case"?i(C,T(":")):e=="default"?i(T(":")):e=="catch"?i(x("form"),te,Sr,B,w,X):e=="export"?i(x("stat"),Vr,w):e=="import"?i(x("stat"),$r,w):e=="async"?i(B):r=="@"?i(C,B):g(x("stat"),C,T(";"),w)}function Sr(e){if(e=="(")return i(me,T(")"))}function C(e,r){return ut(e,r,!1)}function Q(e,r){return ut(e,r,!0)}function He(e){return e!="("?g():i(x(")"),he,T(")"),w)}function ut(e,r,o){if(l.state.fatArrowAt==l.stream.start){var u=o?dt:ft;if(e=="(")return i(te,x(")"),$(me,")"),w,T("=>"),u,X);if(e=="variable")return g(te,Y,T("=>"),u,X)}var p=o?ke:de;return V.hasOwnProperty(e)?i(p):e=="function"?i(ce,p):e=="class"||c&&r=="interface"?(l.marked="keyword",i(x("form"),Br,w)):e=="keyword c"||e=="async"?i(o?Q:C):e=="("?i(x(")"),he,T(")"),w,p):e=="operator"||e=="spread"?i(o?Q:C):e=="["?i(x("]"),qr,w,p):e=="{"?ve(Ae,"}",null,p):e=="quasi"?g(Ce,p):e=="new"?i(Nr(o)):i()}function he(e){return e.match(/[;\}\)\],]/)?g():g(C)}function de(e,r){return e==","?i(he):ke(e,r,!1)}function ke(e,r,o){var u=o==!1?de:ke,p=o==!1?C:Q;if(e=="=>")return i(te,o?dt:ft,X);if(e=="operator")return/\+\+|--/.test(r)||c&&r=="!"?i(u):c&&r=="<"&&l.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(x(">"),$(z,">"),w,u):r=="?"?i(C,T(":"),p):i(p);if(e=="quasi")return g(Ce,u);if(e!=";"){if(e=="(")return ve(Q,")","call",u);if(e==".")return i(Lr,u);if(e=="[")return i(x("]"),he,T("]"),w,u);if(c&&r=="as")return l.marked="keyword",i(z,u);if(e=="regexp")return l.state.lastType=l.marked="operator",l.stream.backUp(l.stream.pos-l.stream.start-1),i(p)}}function Ce(e,r){return e!="quasi"?g():r.slice(r.length-2)!="${"?i(Ce):i(he,Tr)}function Tr(e){if(e=="}")return l.marked="string.special",l.state.tokenize=M,i(Ce)}function ft(e){return P(l.stream,l.state),g(e=="{"?B:C)}function dt(e){return P(l.stream,l.state),g(e=="{"?B:Q)}function Nr(e){return function(r){return r=="."?i(e?Er:Ir):r=="variable"&&c?i(jr,e?ke:de):g(e?Q:C)}}function Ir(e,r){if(r=="target")return l.marked="keyword",i(de)}function Er(e,r){if(r=="target")return l.marked="keyword",i(ke)}function zr(e){return e==":"?i(w,B):g(de,T(";"),w)}function Lr(e){if(e=="variable")return l.marked="property",i()}function Ae(e,r){if(e=="async")return l.marked="property",i(Ae);if(e=="variable"||l.style=="keyword"){if(l.marked="property",r=="get"||r=="set")return i(Dr);var o;return c&&l.state.fatArrowAt==l.stream.start&&(o=l.stream.match(/^\s*:\s*/,!1))&&(l.state.fatArrowAt=l.stream.pos+o[0].length),i(pe)}else{if(e=="number"||e=="string")return l.marked=a?"property":l.style+" property",i(pe);if(e=="jsonld-keyword")return i(pe);if(c&&d(r))return l.marked="keyword",i(Ae);if(e=="[")return i(C,ge,T("]"),pe);if(e=="spread")return i(Q,pe);if(r=="*")return l.marked="keyword",i(Ae);if(e==":")return g(pe)}}function Dr(e){return e!="variable"?g(pe):(l.marked="property",i(ce))}function pe(e){if(e==":")return i(Q);if(e=="(")return g(ce)}function $(e,r,o){function u(p,N){if(o?o.indexOf(p)>-1:p==","){var L=l.state.lexical;return L.info=="call"&&(L.pos=(L.pos||0)+1),i(function(H,Z){return H==r||Z==r?g():g(e)},u)}return p==r||N==r?i():o&&o.indexOf(";")>-1?g(e):i(T(r))}return function(p,N){return p==r||N==r?i():g(e,u)}}function ve(e,r,o){for(var u=3;u<arguments.length;u++)l.cc.push(arguments[u]);return i(x(r,o),$(e,r),w)}function Oe(e){return e=="}"?i():g(B,Oe)}function ge(e,r){if(c){if(e==":")return i(z);if(r=="?")return i(ge)}}function Mr(e,r){if(c&&(e==":"||r=="in"))return i(z)}function pt(e){if(c&&e==":")return l.stream.match(/^\s*\w+\s+is\b/,!1)?i(C,Cr,z):i(z)}function Cr(e,r){if(r=="is")return l.marked="keyword",i()}function z(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return l.marked="keyword",i(r=="typeof"?Q:z);if(e=="variable"||r=="void")return l.marked="type",i(re);if(r=="|"||r=="&")return i(z);if(e=="string"||e=="number"||e=="atom")return i(re);if(e=="[")return i(x("]"),$(z,"]",","),w,re);if(e=="{")return i(x("}"),Je,w,re);if(e=="(")return i($(Xe,")"),Ar,re);if(e=="<")return i($(z,">"),z);if(e=="quasi")return g(Ze,re)}function Ar(e){if(e=="=>")return i(z)}function Je(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Je):g(xe,Je)}function xe(e,r){if(e=="variable"||l.style=="keyword")return l.marked="property",i(xe);if(r=="?"||e=="number"||e=="string")return i(xe);if(e==":")return i(z);if(e=="[")return i(T("variable"),Mr,T("]"),xe);if(e=="(")return g(be,xe);if(!e.match(/[;\}\)\],]/))return i()}function Ze(e,r){return e!="quasi"?g():r.slice(r.length-2)!="${"?i(Ze):i(z,Or)}function Or(e){if(e=="}")return l.marked="string.special",l.state.tokenize=M,i(Ze)}function Xe(e,r){return e=="variable"&&l.stream.match(/^\s*[?:]/,!1)||r=="?"?i(Xe):e==":"?i(z):e=="spread"?i(Xe):g(z)}function re(e,r){if(r=="<")return i(x(">"),$(z,">"),w,re);if(r=="|"||e=="."||r=="&")return i(z);if(e=="[")return i(z,T("]"),re);if(r=="extends"||r=="implements")return l.marked="keyword",i(z);if(r=="?")return i(z,T(":"),z)}function jr(e,r){if(r=="<")return i(x(">"),$(z,">"),w,re)}function je(){return g(z,Pr)}function Pr(e,r){if(r=="=")return i(z)}function Ye(e,r){return r=="enum"?(l.marked="keyword",i(vt)):g(Y,ge,le,Fr)}function Y(e,r){if(c&&d(r))return l.marked="keyword",i(Y);if(e=="variable")return f(r),i();if(e=="spread")return i(Y);if(e=="[")return ve(Rr,"]");if(e=="{")return ve(mt,"}")}function mt(e,r){return e=="variable"&&!l.stream.match(/^\s*:/,!1)?(f(r),i(le)):(e=="variable"&&(l.marked="property"),e=="spread"?i(Y):e=="}"?g():e=="["?i(C,T("]"),T(":"),mt):i(T(":"),Y,le))}function Rr(){return g(Y,le)}function le(e,r){if(r=="=")return i(Q)}function Fr(e){if(e==",")return i(Ye)}function ht(e,r){if(e=="keyword b"&&r=="else")return i(x("form","else"),B,w)}function kt(e,r){if(r=="await")return i(kt);if(e=="(")return i(x(")"),Kr,w)}function Kr(e){return e=="var"?i(Ye,ye):e=="variable"?i(ye):g(ye)}function ye(e,r){return e==")"?i():e==";"?i(ye):r=="in"||r=="of"?(l.marked="keyword",i(C,ye)):g(C,ye)}function ce(e,r){if(r=="*")return l.marked="keyword",i(ce);if(e=="variable")return f(r),i(ce);if(e=="(")return i(te,x(")"),$(me,")"),w,pt,B,X);if(c&&r=="<")return i(x(">"),$(je,">"),w,ce)}function be(e,r){if(r=="*")return l.marked="keyword",i(be);if(e=="variable")return f(r),i(be);if(e=="(")return i(te,x(")"),$(me,")"),w,pt,X);if(c&&r=="<")return i(x(">"),$(je,">"),w,be)}function gt(e,r){if(e=="keyword"||e=="variable")return l.marked="type",i(gt);if(r=="<")return i(x(">"),$(je,">"),w)}function me(e,r){return r=="@"&&i(C,me),e=="spread"?i(me):c&&d(r)?(l.marked="keyword",i(me)):c&&e=="this"?i(ge,le):g(Y,ge,le)}function Br(e,r){return e=="variable"?yt(e,r):Pe(e,r)}function yt(e,r){if(e=="variable")return f(r),i(Pe)}function Pe(e,r){if(r=="<")return i(x(">"),$(je,">"),w,Pe);if(r=="extends"||r=="implements"||c&&e==",")return r=="implements"&&(l.marked="keyword"),i(c?z:C,Pe);if(e=="{")return i(x("}"),ne,w)}function ne(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||c&&d(r))&&l.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return l.marked="keyword",i(ne);if(e=="variable"||l.style=="keyword")return l.marked="property",i(Re,ne);if(e=="number"||e=="string")return i(Re,ne);if(e=="[")return i(C,ge,T("]"),Re,ne);if(r=="*")return l.marked="keyword",i(ne);if(c&&e=="(")return g(be,ne);if(e==";"||e==",")return i(ne);if(e=="}")return i();if(r=="@")return i(C,ne)}function Re(e,r){if(r=="!"||r=="?")return i(Re);if(e==":")return i(z,le);if(r=="=")return i(Q);var o=l.state.lexical.prev,u=o&&o.info=="interface";return g(u?be:ce)}function Vr(e,r){return r=="*"?(l.marked="keyword",i(et,T(";"))):r=="default"?(l.marked="keyword",i(C,T(";"))):e=="{"?i($(bt,"}"),et,T(";")):g(B)}function bt(e,r){if(r=="as")return l.marked="keyword",i(T("variable"));if(e=="variable")return g(Q,bt)}function $r(e){return e=="string"?i():e=="("?g(C):e=="."?g(de):g(Fe,wt,et)}function Fe(e,r){return e=="{"?ve(Fe,"}"):(e=="variable"&&f(r),r=="*"&&(l.marked="keyword"),i(Ur))}function wt(e){if(e==",")return i(Fe,wt)}function Ur(e,r){if(r=="as")return l.marked="keyword",i(Fe)}function et(e,r){if(r=="from")return l.marked="keyword",i(C)}function qr(e){return e=="]"?i():g($(Q,"]"))}function vt(){return g(x("form"),Y,T("{"),x("}"),$(Wr,"}"),w,w)}function Wr(){return g(Y,le)}function Gr(e,r){return e.lastType=="operator"||e.lastType==","||A.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function Qr(e,r,o){return r.tokenize==j&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(o||0)))}return{name:t.name,startState:function(e){var r={tokenize:j,lastType:"sof",cc:[],lexical:new D(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new E(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),P(e,r)),r.tokenize!=v&&e.eatSpace())return null;var o=r.tokenize(e,r);return q=="comment"?o:(r.lastType=q=="operator"&&(U=="++"||U=="--")?"incdec":q,ae(r,o,q,U,e))},indent:function(e,r,o){if(e.tokenize==v||e.tokenize==M)return null;if(e.tokenize!=j)return 0;var u=r&&r.charAt(0),p=e.lexical,N;if(!/^\s*else\b/.test(r))for(var L=e.cc.length-1;L>=0;--L){var H=e.cc[L];if(H==w)p=p.prev;else if(H!=ht&&H!=X)break}for(;(p.type=="stat"||p.type=="form")&&(u=="}"||(N=e.cc[e.cc.length-1])&&(N==de||N==ke)&&!/^[,\.=+\-*:?[\(]/.test(r));)p=p.prev;n&&p.type==")"&&p.prev.type=="stat"&&(p=p.prev);var Z=p.type,_e=u==Z;return Z=="vardef"?p.indented+(e.lastType=="operator"||e.lastType==","?p.info.length+1:0):Z=="form"&&u=="{"?p.indented:Z=="form"?p.indented+o.unit:Z=="stat"?p.indented+(Gr(e,r)?n||o.unit:0):p.info=="switch"&&!_e&&t.doubleIndentSwitch!=!1?p.indented+(/^(?:case|default)\b/.test(r)?o.unit:2*o.unit):p.align?p.column+(_e?0:1):p.indented+(_e?0:o.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:s?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var wn=Ge({name:"javascript"}),vn=Ge({name:"json",json:!0}),xn=Ge({name:"json",jsonld:!0}),dr=Ge({name:"typescript",typescript:!0});var pr=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g;function mr(t,n){return n?nn(t):rn(t)}function rn(t){for(let n of["solve","main"]){let a=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!a)continue;let s=a.index+a[0].length;pr.lastIndex=s;let c=1,k=-1,S;for(;c&&(S=pr.exec(t));)S[0]==="{"?c++:S[0]==="}"&&!--c&&(k=S.index);if(!(k<0))return hr(t,s,k)}return-1}function nn(t){for(let n of["solve","main"]){let a=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!a)continue;let s=a.index+a[0].length,c=s;for(let k of t.slice(s+1).split(`
`)){if(k.trim()&&k.length-k.trimStart().length<=a[1].length)break;c+=k.length+1}return hr(t,s,Math.min(c,t.length))}return-1}function hr(t,n,a){let s=n,c=-1,k=-1,S=t.slice(n,a).split(`
`);for(let A=0;A<S.length;A++){let O=S[A],F=s+O.length;(A&&A<S.length-1||A&&O.trim())&&(O.trim()?/^\s*(return\b|pass\s*$)/.test(O)||(c=s+O.trimEnd().length):O&&k<0&&(k=F)),s=F+1}return k>=0?k:c>=0?c:n}var kr=1e3;function oe(t,n={},...a){let s=document.createElement(t);for(let[c,k]of Object.entries(n))c in s?s[c]=k:s.setAttribute(c,k);return s.append(...a),s}function on(t){let n=Be(t.state),a=(v,M,K)=>oe("input",{type:"text",placeholder:v,"aria-label":v,value:M,spellcheck:!1,autocomplete:"off",...K?{"main-field":"true"}:{}}),s=a("Find",n.search,!0),c=a("Replace with",n.replace),k=oe("output",{className:"cm-find-count","aria-live":"polite"}),S=(v,M,K)=>{let P=oe("button",{type:"button",title:M,"aria-label":M,"aria-pressed":String(K),className:"cm-find-flag"},v);return P.onclick=()=>{P.setAttribute("aria-pressed",String(P.getAttribute("aria-pressed")!=="true")),I()},P},A=S("Aa","Match case",n.caseSensitive),O=S("ab","Whole word",n.wholeWord),F=S(".*","Regular expression",n.regexp),q=v=>v.getAttribute("aria-pressed")==="true",U=(v,M,K)=>{let P=oe("button",{type:"button",title:M,"aria-label":M},v);return P.onclick=()=>{K(t),j()},P};function I(){let v=new qt({search:s.value,replace:c.value,caseSensitive:q(A),wholeWord:q(O),regexp:q(F)});v.eq(Be(t.state))||t.dispatch({effects:rt.of(v)}),j()}function j(){let v=Be(t.state);if(W.classList.remove("cm-find-none"),!v.search){k.textContent="";return}if(!v.valid){k.textContent="Bad pattern",W.classList.add("cm-find-none");return}let{from:M,to:K}=t.state.selection.main,P=v.getCursor(t.state),V=0,D=0;for(let _=P.next();!_.done&&V<kr;_=P.next())V++,_.value.from===M&&_.value.to===K&&(D=V);k.textContent=V?(D?D+" of ":"")+V+(V===kr?"+":"")+(D?"":V===1?" match":" matches"):"No matches",W.classList.toggle("cm-find-none",!V)}let W=oe("div",{className:"cm-find",role:"search","aria-label":"Find and replace"},oe("div",{className:"cm-find-row"},oe("span",{className:"cm-find-field"},s,A,O,F),k,U("\u2191","Previous match (Shift+Enter)",it),U("\u2193","Next match (Enter)",nt),U("\u2715","Close (Esc)",v=>{Te(v),v.focus()})),oe("div",{className:"cm-find-row"},oe("span",{className:"cm-find-field"},c),U("Replace","Replace this match",ot),U("Replace all","Replace every match",Gt)));return s.oninput=c.oninput=I,W.onkeydown=v=>{v.key==="Escape"?(v.preventDefault(),v.stopPropagation(),Te(t),t.focus()):v.key==="Enter"&&!v.ctrlKey&&!v.metaKey&&v.target.tagName==="INPUT"&&(v.preventDefault(),(v.target===c?ot:v.shiftKey?it:nt)(t),j())},{dom:W,top:!0,mount(){s.select(),j()},update(v){(v.docChanged||v.selectionSet)&&j();for(let M of v.transactions)for(let K of M.effects)K.is(rt)&&K.value.search!==s.value&&(s.value=K.value.search,j())}}}var gr=Ut({top:!0,createPanel:on});var yr=_t.define(),st=class extends Tt{constructor(n,a){super(),this.severity=n,this.text=a}eq(n){return n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+this.severity,n.setAttribute("role","note"),n.textContent=this.text,n}},Qe=class extends zt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},an={error:new Qe("error"),warning:new Qe("warning")},ln=xt.define({create:()=>[],update(t,n){for(let a of n.effects)if(a.is(yr))return a.value;return!n.docChanged||!t.length?t:t.filter(a=>{let s=n.startState.doc.lineAt(a.from);return!n.changes.touchesRange(s.from,s.to)}).map(a=>({...a,from:n.changes.mapPos(a.from,1)}))},provide:t=>[ee.decorations.compute([t],n=>{let a=[];for(let s of n.field(t)){let c=n.doc.lineAt(s.from);a.push(Ke.line({class:"cm-diag-line cm-diag-"+s.severity}).range(c.from)),a.push(Ke.widget({widget:new st(s.severity,s.message),block:!0,side:1}).range(c.to))}return Ke.set(a,!0)}),Lt.compute([t],n=>St.of(n.field(t).map(a=>an[a.severity].range(a.from)),!0))]}),br=ln;function wr(t,n){let a=new Map;for(let c of n){if(!(c.line>=1)||c.line>t.doc.lines)continue;let k=c.severity==="warning"?"warning":"error",S=a.get(c.line);S?(S.message.length<600&&(S.message+=`
`+c.message),k==="error"&&(S.severity=k)):a.set(c.line,{from:t.doc.line(c.line).from,severity:k,message:String(c.message),column:c.column})}let s=[...a.values()].sort((c,k)=>c.from-k.from);return{effect:yr.of(s),first:s.find(c=>c.severity==="error")||s[0]}}var we=()=>import("./cm-cpp-DI5EPGDC.js"),vr={c:we,cpp:we,cc:we,cxx:we,h:we,hpp:we,py:()=>import("./cm-python-6YRESNJW.js"),java:()=>import("./cm-java-YYRMMB4A.js"),rs:()=>import("./cm-rust-PBPXJH3L.js"),go:()=>import("./cm-go-L74C42P3.js"),js:()=>import("./cm-javascript-ILJN2NOF.js")},xr={c:ar,cs:lr,kt:sr,ts:dr},fe=(t,n,a)=>({tag:t,color:"var(--syn-"+n+")",...a}),cn=Ot.define([fe([b.keyword,b.modifier,b.controlKeyword,b.definitionKeyword,b.moduleKeyword,b.operatorKeyword,b.self],"kw"),fe([b.typeName,b.className,b.namespace,b.standard(b.typeName)],"type"),fe([b.function(b.variableName),b.function(b.propertyName),b.function(b.definition(b.variableName)),b.macroName,b.standard(b.variableName)],"fn"),fe([b.string,b.character,b.special(b.string),b.regexp,b.escape],"str"),fe([b.number,b.bool,b.null,b.atom],"num"),fe([b.meta,b.processingInstruction,b.annotation],"meta"),fe(b.comment,"com",{fontStyle:"italic"}),fe([b.operator,b.definitionOperator,b.compareOperator,b.arithmeticOperator,b.logicOperator,b.updateOperator],"op"),{tag:[b.punctuation,b.separator,b.bracket],color:"var(--quiet)"},{tag:[b.variableName,b.propertyName],color:"var(--ink)"}]);function _r({wrap:t,relative:n,brackets:a=!0,indent:s="4"}){let c=s==="tab";return[Dt(n?{formatNumber:(k,S)=>{if(k>S.doc.lines)return String(k);let A=S.doc.lineAt(S.selection.main.head).number;return String(k===A?k:Math.abs(k-A))}}:{}),t?ee.lineWrapping:[],a?Jt():[],Ct.of(c?"	":" ".repeat(Number(s))),tt.tabSize.of(c?4:Number(s))]}function Vn(t,{source:n,path:a,onChange:s,onSave:c,onPosition:k,onRun:S,onReview:A,onQuit:O,onMode:F,look:q={},line:U=1}){let I=new Se,j=new Se,W=new Se,v=new Se,M=a.split(".").pop(),K=()=>xr[M]?Rt.define(xr[M]):[],P=n.replace(/\r\n?/g,`
`),V=tt.create({doc:P,extensions:[j.of([]),W.of([]),I.of(_r(q)),gr,Mt(),Et(),Ft(),It(),$t(),Pt(),At(),v.of(vr[M]?[]:K()),jt(cn),br,Nt.of([...Zt,...Bt,...Kt,...Ht,Vt]),ee.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),ee.updateListener.of(f=>{f.docChanged&&s(f.state.doc),(f.docChanged||f.selectionSet)&&D(f.state)})]});function D(f){if(!k)return;let y=f.selection.main.head,d=f.doc.lineAt(y);k(d.number,y-d.from+1)}let _=new ee({parent:t,state:V}),ae=!1;vr[M]?.().then(({grammar:f})=>{ae||_.dispatch({effects:v.reconfigure(f())})},()=>{ae||_.dispatch({effects:v.reconfigure(K())})});let l=U>1&&U<=V.doc.lines?V.doc.line(U).to:mr(P,M==="py");l>=0&&_.dispatch({selection:{anchor:l},effects:ee.scrollIntoView(l,{y:"center"})}),D(_.state);let g=0,i=0,m;return{doc:()=>_.state.doc,focus:()=>_.focus(),look(f){_.dispatch({effects:I.reconfigure(_r(f))}),_.requestMeasure()},find(){Wt(_.state)?(Te(_),_.focus()):Qt(_)},diagnostics(f){let{effect:y,first:d}=wr(_.state,f||[]);_.dispatch({effects:d?[y,ee.scrollIntoView(d.from,{y:"center"})]:y})},goto(f,y=1){if(!(f>=1)||f>_.state.doc.lines)return;let d=_.state.doc.line(f),E=Math.min(d.to,d.from+Math.max(0,y-1));_.dispatch({selection:{anchor:E},effects:ee.scrollIntoView(E,{y:"center"})}),_.focus()},async vim(f){let y=++g,d=f&&await import("./cm-vim-VKC5KXUW.js");y===g&&(_.dispatch({effects:j.reconfigure(d?d.bindings(_,{save:c,run:S,submit:A,quit:O}):[])}),d&&d.watch(_,F||(()=>{})))},async intelligence(f){let y=++i;if(m?.disconnect(),m=void 0,_.dispatch({effects:W.reconfigure([])}),!["manual","auto"].includes(f.mode))return;let{connect:d}=await import("./cm-intelligence-74ZJLC2X.js");y===i&&(m=d(_,f),_.dispatch({effects:W.reconfigure(m.extensions)}))},command(f){return m?.command(f)},destroy(){ae=!0,++g,++i,m?.disconnect(),_.destroy()}}}export{Vn as createView};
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
