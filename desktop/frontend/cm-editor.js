import{e as ar,f as lr}from"./cm-chunk-SGR2ANLZ.js";import{A as st,B as nr,C as ir,D as ve,E as or,b as Gt,c as it,d as Qt,g as Jt,p as Zt,q as Xt,s as Yt,t as er,u as tr,v as ot,w as $e,x as rr,y as at,z as lt}from"./cm-chunk-KVSTQHCX.js";import{Aa as Ht,D as J,E as At,G as Ct,I as Ot,Q as Pt,R as Rt,S as jt,T as Ft,aa as w,ia as Kt,ja as Vt,k as Dt,ka as Bt,l as nt,m as Ie,o as zt,r as Ve,sa as $t,u as Lt,wa as Ut,xa as qt,y as Mt,ya as Wt,z as Be}from"./cm-chunk-AEF44JBX.js";function ft(t,n,o,c,l,d){this.indented=t,this.column=n,this.type=o,this.info=c,this.align=l,this.prev=d}function Ue(t,n,o,c){var l=t.indented;return t.context&&t.context.type=="statement"&&o!="statement"&&(l=t.context.indented),t.context=new ft(l,n,o,c,null,t.context)}function Ee(t){var n=t.context.type;return(n==")"||n=="]"||n=="}")&&(t.indented=t.context.indented),t.context=t.context.prev}function sr(t,n,o){if(n.prevToken=="variable"||n.prevToken=="type"||/\S(?:[^- ]>|[*\]])\s*$|\*$/.test(t.string.slice(0,o))||n.typeAtEndOfLine&&t.column()==t.indentation())return!0}function ct(t){for(;;){if(!t||t.type=="top")return!0;if(t.type=="}"&&t.prev.info!="namespace")return!1;t=t.prev}}function ee(t){var n=t.statementIndentUnit,o=t.dontAlignCalls,c=t.keywords||{},l=t.types||{},d=t.builtin||{},b=t.blockKeywords||{},z=t.defKeywords||{},O=t.atoms||{},L=t.hooks||{},F=t.multiLineStrings,K=t.indentStatements!==!1,T=t.indentSwitch!==!1,V=t.namespaceSeparator,ne=t.isPunctuationChar||/[\[\]{}\(\),;\:\.]/,Z=t.numberStart||/[\d\.]/,Q=t.number||/^(?:0x[a-f\d]+|0b[01]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(u|ll?|l|f)?/i,H=t.isOperatorChar||/[+\-*&%=<>!?|\/]/,p=t.isIdentifierChar||/[\w\$_\xa1-\uffff]/,P=t.isReservedIdentifier||!1,N,B;function q(g,k){var _=g.next();if(L[_]){var y=L[_](g,k);if(y!==!1)return y}if(_=='"'||_=="'")return k.tokenize=s(_),k.tokenize(g,k);if(Z.test(_)){if(g.backUp(1),g.match(Q))return"number";g.next()}if(ne.test(_))return N=_,null;if(_=="/"){if(g.eat("*"))return k.tokenize=u,u(g,k);if(g.eat("/"))return g.skipToEnd(),"comment"}if(H.test(_)){for(;!g.match(/^\/[\/*]/,!1)&&g.eat(H););return"operator"}if(g.eatWhile(p),V)for(;g.match(V);)g.eatWhile(p);var I=g.current();return le(c,I)?(le(b,I)&&(N="newstatement"),le(z,I)&&(B=!0),"keyword"):le(l,I)?"type":le(d,I)||P&&P(I)?(le(b,I)&&(N="newstatement"),"builtin"):le(O,I)?"atom":"variable"}function s(g){return function(k,_){for(var y=!1,I,R=!1;(I=k.next())!=null;){if(I==g&&!y){R=!0;break}y=!y&&I=="\\"}return(R||!(y||F))&&(_.tokenize=null),"string"}}function u(g,k){for(var _=!1,y;y=g.next();){if(y=="/"&&_){k.tokenize=null;break}_=y=="*"}return"comment"}function i(g,k){t.typeFirstDefinitions&&g.eol()&&ct(k.context)&&(k.typeAtEndOfLine=sr(g,k,g.pos))}return{name:t.name,startState:function(g){return{tokenize:null,context:new ft(-g,0,"top",null,!1),indented:0,startOfLine:!0,prevToken:null}},token:function(g,k){var _=k.context;if(g.sol()&&(_.align==null&&(_.align=!1),k.indented=g.indentation(),k.startOfLine=!0),g.eatSpace())return i(g,k),null;N=B=null;var y=(k.tokenize||q)(g,k);if(y=="comment"||y=="meta")return y;if(_.align==null&&(_.align=!0),N==";"||N==":"||N==","&&g.match(/^\s*(?:\/\/.*)?$/,!1))for(;k.context.type=="statement";)Ee(k);else if(N=="{")Ue(k,g.column(),"}");else if(N=="[")Ue(k,g.column(),"]");else if(N=="(")Ue(k,g.column(),")");else if(N=="}"){for(;_.type=="statement";)_=Ee(k);for(_.type=="}"&&(_=Ee(k));_.type=="statement";)_=Ee(k)}else N==_.type?Ee(k):K&&((_.type=="}"||_.type=="top")&&N!=";"||_.type=="statement"&&N=="newstatement")&&Ue(k,g.column(),"statement",g.current());if(y=="variable"&&(k.prevToken=="def"||t.typeFirstDefinitions&&sr(g,k,g.start)&&ct(k.context)&&g.match(/^\s*\(/,!1))&&(y="def"),L.token){var I=L.token(g,k,y);I!==void 0&&(y=I)}return y=="def"&&t.styleDefs===!1&&(y="variable"),k.startOfLine=!1,k.prevToken=B?"def":y||N,i(g,k),y},indent:function(g,k,_){if(g.tokenize!=q&&g.tokenize!=null||g.typeAtEndOfLine&&ct(g.context))return null;var y=g.context,I=k&&k.charAt(0),R=I==y.type;if(y.type=="statement"&&I=="}"&&(y=y.prev),t.dontIndentStatements)for(;y.type=="statement"&&t.dontIndentStatements.test(y.info);)y=y.prev;if(L.indent){var se=L.indent(g,y,k,_.unit);if(typeof se=="number")return se}var x=y.prev&&y.prev.info=="switch";if(t.allmanIndentation&&/[{(]/.test(I)){for(;y.type!="top"&&y.type!="}";)y=y.prev;return y.indented}return y.type=="statement"?y.indented+(I=="{"?0:n||_.unit):y.align&&(!o||y.type!=")")?y.column+(R?0:1):y.type==")"&&!R?y.indented+(n||_.unit):y.indented+(R?0:_.unit)+(!R&&x&&!/^(?:case|default)\b/.test(k)?_.unit:0)},languageData:{indentOnInput:T?/^\s*(?:case .*?:|default:|\{\}?|\})$/:/^\s*[{}]$/,commentTokens:{line:"//",block:{open:"/*",close:"*/"}},autocomplete:Object.keys(c).concat(Object.keys(l)).concat(Object.keys(d)).concat(Object.keys(O)),...t.languageData}}}function h(t){for(var n={},o=t.split(" "),c=0;c<o.length;++c)n[o[c]]=!0;return n}function le(t,n){return typeof t=="function"?t(n):t.propertyIsEnumerable(n)}var ze="auto if break case register continue return default do sizeof static else struct switch extern typedef union for goto while enum const volatile inline restrict asm fortran",fr="alignas alignof and and_eq audit axiom bitand bitor catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export final friend import module mutable namespace new noexcept not not_eq operator or or_eq override private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw try typeid typename using virtual xor xor_eq",dr="bycopy byref in inout oneway out self super atomic nonatomic retain copy readwrite readonly strong weak assign typeof nullable nonnull null_resettable _cmd @interface @implementation @end @protocol @encode @property @synthesize @dynamic @class @public @package @private @protected @required @optional @try @catch @finally @import @selector @encode @defs @synchronized @autoreleasepool @compatibility_alias @available",pr="FOUNDATION_EXPORT FOUNDATION_EXTERN NS_INLINE NS_FORMAT_FUNCTION  NS_RETURNS_RETAINEDNS_ERROR_ENUM NS_RETURNS_NOT_RETAINED NS_RETURNS_INNER_POINTER NS_DESIGNATED_INITIALIZER NS_ENUM NS_OPTIONS NS_REQUIRES_NIL_TERMINATION NS_ASSUME_NONNULL_BEGIN NS_ASSUME_NONNULL_END NS_SWIFT_NAME NS_REFINED_FOR_SWIFT",fn=h("int long char short double float unsigned signed void bool"),dn=h("SEL instancetype id Class Protocol BOOL");function Le(t){return le(fn,t)||/.+_t$/.test(t)}function mr(t){return Le(t)||le(dn,t)}var Me="case do else for if switch while struct enum union",We="struct enum union";function de(t,n){if(!n.startOfLine)return!1;for(var o,c=null;o=t.peek();){if(o=="\\"&&t.match(/^.$/)){c=de;break}else if(o=="/"&&t.match(/^\/[\/\*]/,!1))break;t.next()}return n.tokenize=c,"meta"}function He(t,n){return n.prevToken=="type"?"type":!1}function Ge(t){return!t||t.length<2||t[0]!="_"?!1:t[1]=="_"||t[1]!==t[1].toLowerCase()}function U(t){return t.eatWhile(/[\w\.']/),"number"}function fe(t,n){if(t.backUp(1),t.match(/^(?:R|u8R|uR|UR|LR)/)){var o=t.match(/^"([^\s\\()]{0,16})\(/);return o?(n.cpp11RawStringDelim=o[1],n.tokenize=ur,ur(t,n)):!1}return t.match(/^(?:u8|u|U|L)/)?t.match(/^["']/,!1)?"string":!1:(t.next(),!1)}function hr(t){var n=/(\w+)::~?(\w+)$/.exec(t);return n&&n[1]==n[2]}function cr(t,n){for(var o;(o=t.next())!=null;)if(o=='"'&&!t.eat('"')){n.tokenize=null;break}return"string"}function ur(t,n){var o=n.cpp11RawStringDelim.replace(/[^\w\s]/g,"\\$&"),c=t.match(new RegExp(".*?\\)"+o+'"'));return c?n.tokenize=null:t.skipToEnd(),"string"}var gr=ee({name:"c",keywords:h(ze),types:Le,blockKeywords:h(Me),defKeywords:h(We),typeFirstDefinitions:!0,atoms:h("NULL true false"),isReservedIdentifier:Ge,hooks:{"#":de,"*":He}}),Dn=ee({name:"cpp",keywords:h(ze+" "+fr),types:Le,blockKeywords:h(Me+" class try catch"),defKeywords:h(We+" class namespace"),typeFirstDefinitions:!0,atoms:h("true false NULL nullptr"),dontIndentStatements:/^template$/,isIdentifierChar:/[\w\$_~\xa1-\uffff]/,isReservedIdentifier:Ge,hooks:{"#":de,"*":He,u:fe,U:fe,L:fe,R:fe,0:U,1:U,2:U,3:U,4:U,5:U,6:U,7:U,8:U,9:U,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&hr(t.current()))return"def"}},namespaceSeparator:"::"}),zn=ee({name:"java",keywords:h("abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try volatile while @interface"),types:h("var byte short int long float double boolean char void Boolean Byte Character Double Float Integer Long Number Object Short String StringBuffer StringBuilder Void"),blockKeywords:h("catch class do else finally for if switch try while"),defKeywords:h("class interface enum @interface"),typeFirstDefinitions:!0,atoms:h("true false null"),number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+\.?\d*|\.\d+)(?:e[-+]?[\d_]+)?)(u|ll?|l|f)?/i,hooks:{"@":function(t){return t.match("interface",!1)?!1:(t.eatWhile(/[\w\$_]/),"meta")},'"':function(t,n){return t.match(/""$/)?(n.tokenize=kr,n.tokenize(t,n)):!1}}}),yr=ee({name:"csharp",keywords:h("abstract as async await base break case catch checked class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in init interface internal is lock namespace new operator out override params private protected public readonly record ref required return sealed sizeof stackalloc static struct switch this throw try typeof unchecked unsafe using virtual void volatile while add alias ascending descending dynamic from get global group into join let orderby partial remove select set value var yield"),types:h("Action Boolean Byte Char DateTime DateTimeOffset Decimal Double Func Guid Int16 Int32 Int64 Object SByte Single String Task TimeSpan UInt16 UInt32 UInt64 bool byte char decimal double short int long object sbyte float string ushort uint ulong"),blockKeywords:h("catch class do else finally for foreach if struct switch try while"),defKeywords:h("class interface namespace record struct var"),typeFirstDefinitions:!0,atoms:h("true false null"),hooks:{"@":function(t,n){return t.eat('"')?(n.tokenize=cr,cr(t,n)):(t.eatWhile(/[\w\$_]/),"meta")}}});function kr(t,n){for(var o=!1;!t.eol();){if(!o&&t.match('"""')){n.tokenize=null;break}o=t.next()=="\\"&&!o}return"string"}function De(t){return function(n,o){for(var c;c=n.next();)if(c=="*"&&n.eat("/"))if(t==1){o.tokenize=null;break}else return o.tokenize=De(t-1),o.tokenize(n,o);else if(c=="/"&&n.eat("*"))return o.tokenize=De(t+1),o.tokenize(n,o);return"comment"}}var Ln=ee({name:"scala",keywords:h("abstract case catch class def do else extends final finally for forSome if implicit import lazy match new null object override package private protected return sealed super this throw trait try type val var while with yield _ assert assume require print println printf readLine readBoolean readByte readShort readChar readInt readLong readFloat readDouble"),types:h("AnyVal App Application Array BufferedIterator BigDecimal BigInt Char Console Either Enumeration Equiv Error Exception Fractional Function IndexedSeq Int Integral Iterable Iterator List Map Numeric Nil NotNull Option Ordered Ordering PartialFunction PartialOrdering Product Proxy Range Responder Seq Serializable Set Specializable Stream StringBuilder StringContext Symbol Throwable Traversable TraversableOnce Tuple Unit Vector Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void"),multiLineStrings:!0,blockKeywords:h("catch class enum do else finally for forSome if match switch try while"),defKeywords:h("class enum def object package trait type val var"),atoms:h("true false null"),indentStatements:!1,indentSwitch:!1,isOperatorChar:/[+\-*&%=<>!?|\/#:@]/,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return t.match('""')?(n.tokenize=kr,n.tokenize(t,n)):!1},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"character":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},"=":function(t,n){var o=n.context;return o.type=="}"&&o.align&&t.eat(">")?(n.context=new ft(o.indented,o.column,o.type,o.info,null,o.prev),"operator"):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function pn(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!t&&!c&&n.match('"')){d=!0;break}if(t&&n.match('"""')){d=!0;break}l=n.next(),!c&&l=="$"&&n.match("{")&&n.skipTo("}"),c=!c&&l=="\\"&&!t}return(d||!t)&&(o.tokenize=null),"string"}}var br=ee({name:"kotlin",keywords:h("package as typealias class interface this super val operator var fun for is in This throw return annotation break continue object if else while do try when !in !is as? file import where by get set abstract enum open inner override private public internal protected catch finally out final vararg reified dynamic companion constructor init sealed field property receiver param sparam lateinit data inline noinline tailrec external annotation crossinline const operator infix suspend actual expect setparam"),types:h("Boolean Byte Character CharSequence Class ClassLoader Cloneable Comparable Compiler Double Exception Float Integer Long Math Number Object Package Pair Process Runtime Runnable SecurityManager Short StackTraceElement StrictMath String StringBuffer System Thread ThreadGroup ThreadLocal Throwable Triple Void Annotation Any BooleanArray ByteArray Char CharArray DeprecationLevel DoubleArray Enum FloatArray Function Int IntArray Lazy LazyThreadSafetyMode LongArray Nothing ShortArray Unit"),intendSwitch:!1,indentStatements:!1,multiLineStrings:!0,number:/^(?:0x[a-f\d_]+|0b[01_]+|(?:[\d_]+(\.\d+)?|\.\d+)(?:e[-+]?[\d_]+)?)(ul?|l|f)?/i,blockKeywords:h("catch class do else finally for if where try while enum"),defKeywords:h("class val var object interface fun"),atoms:h("true false null this"),hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},"*":function(t,n){return n.prevToken=="."?"variable":"operator"},'"':function(t,n){return n.tokenize=pn(t.match('""')),n.tokenize(t,n)},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1},indent:function(t,n,o,c){var l=o&&o.charAt(0);if((t.prevToken=="}"||t.prevToken==")")&&o=="")return t.indented;if(t.prevToken=="operator"&&o!="}"&&t.context.type!="}"||t.prevToken=="variable"&&l=="."||(t.prevToken=="}"||t.prevToken==")")&&l==".")return c*2+n.indented;if(n.align&&n.type=="}")return n.indented+(t.context.type==(o||"").charAt(0)?0:c)}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}}),Mn=ee({name:"shader",keywords:h("sampler1D sampler2D sampler3D samplerCube sampler1DShadow sampler2DShadow const attribute uniform varying break continue discard return for while do if else struct in out inout"),types:h("float int bool void vec2 vec3 vec4 ivec2 ivec3 ivec4 bvec2 bvec3 bvec4 mat2 mat3 mat4"),blockKeywords:h("for while do if else struct"),builtin:h("radians degrees sin cos tan asin acos atan pow exp log exp2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize ftransform faceforward reflect refract matrixCompMult lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not texture1D texture1DProj texture1DLod texture1DProjLod texture2D texture2DProj texture2DLod texture2DProjLod texture3D texture3DProj texture3DLod texture3DProjLod textureCube textureCubeLod shadow1D shadow2D shadow1DProj shadow2DProj shadow1DLod shadow2DLod shadow1DProjLod shadow2DProjLod dFdx dFdy fwidth noise1 noise2 noise3 noise4"),atoms:h("true false gl_FragColor gl_SecondaryColor gl_Normal gl_Vertex gl_MultiTexCoord0 gl_MultiTexCoord1 gl_MultiTexCoord2 gl_MultiTexCoord3 gl_MultiTexCoord4 gl_MultiTexCoord5 gl_MultiTexCoord6 gl_MultiTexCoord7 gl_FogCoord gl_PointCoord gl_Position gl_PointSize gl_ClipVertex gl_FrontColor gl_BackColor gl_FrontSecondaryColor gl_BackSecondaryColor gl_TexCoord gl_FogFragCoord gl_FragCoord gl_FrontFacing gl_FragData gl_FragDepth gl_ModelViewMatrix gl_ProjectionMatrix gl_ModelViewProjectionMatrix gl_TextureMatrix gl_NormalMatrix gl_ModelViewMatrixInverse gl_ProjectionMatrixInverse gl_ModelViewProjectionMatrixInverse gl_TextureMatrixTranspose gl_ModelViewMatrixInverseTranspose gl_ProjectionMatrixInverseTranspose gl_ModelViewProjectionMatrixInverseTranspose gl_TextureMatrixInverseTranspose gl_NormalScale gl_DepthRange gl_ClipPlane gl_Point gl_FrontMaterial gl_BackMaterial gl_LightSource gl_LightModel gl_FrontLightModelProduct gl_BackLightModelProduct gl_TextureColor gl_EyePlaneS gl_EyePlaneT gl_EyePlaneR gl_EyePlaneQ gl_FogParameters gl_MaxLights gl_MaxClipPlanes gl_MaxTextureUnits gl_MaxTextureCoords gl_MaxVertexAttribs gl_MaxVertexUniformComponents gl_MaxVaryingFloats gl_MaxVertexTextureImageUnits gl_MaxTextureImageUnits gl_MaxFragmentUniformComponents gl_MaxCombineTextureImageUnits gl_MaxDrawBuffers"),indentSwitch:!1,hooks:{"#":de}}),An=ee({name:"nesc",keywords:h(ze+" as atomic async call command component components configuration event generic implementation includes interface module new norace nx_struct nx_union post provides signal task uses abstract extends"),types:Le,blockKeywords:h(Me),atoms:h("null true false"),hooks:{"#":de}}),Cn=ee({name:"objectivec",keywords:h(ze+" "+dr),types:mr,builtin:h(pr),blockKeywords:h(Me+" @synthesize @try @catch @finally @autoreleasepool @synchronized"),defKeywords:h(We+" @interface @implementation @protocol @class"),dontIndentStatements:/^@.*$/,typeFirstDefinitions:!0,atoms:h("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ge,hooks:{"#":de,"*":He}}),On=ee({name:"objectivecpp",keywords:h(ze+" "+dr+" "+fr),types:mr,builtin:h(pr),blockKeywords:h(Me+" @synthesize @try @catch @finally @autoreleasepool @synchronized class try catch"),defKeywords:h(We+" @interface @implementation @protocol @class class namespace"),dontIndentStatements:/^@.*$|^template$/,typeFirstDefinitions:!0,atoms:h("YES NO NULL Nil nil true false nullptr"),isReservedIdentifier:Ge,hooks:{"#":de,"*":He,u:fe,U:fe,L:fe,R:fe,0:U,1:U,2:U,3:U,4:U,5:U,6:U,7:U,8:U,9:U,token:function(t,n,o){if(o=="variable"&&t.peek()=="("&&(n.prevToken==";"||n.prevToken==null||n.prevToken=="}")&&hr(t.current()))return"def"}},namespaceSeparator:"::"}),Pn=ee({name:"squirrel",keywords:h("base break clone continue const default delete enum extends function in class foreach local resume return this throw typeof yield constructor instanceof static"),types:Le,blockKeywords:h("case catch class else for foreach if switch try while"),defKeywords:h("function local class"),typeFirstDefinitions:!0,atoms:h("true false null"),hooks:{"#":de}}),qe=null;function wr(t){return function(n,o){for(var c=!1,l,d=!1;!n.eol();){if(!c&&n.match('"')&&(t=="single"||n.match('""'))){d=!0;break}if(!c&&n.match("``")){qe=wr(t),d=!0;break}l=n.next(),c=t=="single"&&!c&&l=="\\"}return d&&(o.tokenize=null),"string"}}var Rn=ee({name:"ceylon",keywords:h("abstracts alias assembly assert assign break case catch class continue dynamic else exists extends finally for function given if import in interface is let module new nonempty object of out outer package return satisfies super switch then this throw try value void while"),types:function(t){var n=t.charAt(0);return n===n.toUpperCase()&&n!==n.toLowerCase()},blockKeywords:h("case catch class dynamic else finally for function if interface module new object switch try while"),defKeywords:h("class dynamic function interface module object package value"),builtin:h("abstract actual aliased annotation by default deprecated doc final formal late license native optional sealed see serializable shared suppressWarnings tagged throws variable"),isPunctuationChar:/[\[\]{}\(\),;\:\.`]/,isOperatorChar:/[+\-*&%=<>!?|^~:\/]/,numberStart:/[\d#$]/,number:/^(?:#[\da-fA-F_]+|\$[01_]+|[\d_]+[kMGTPmunpf]?|[\d_]+\.[\d_]+(?:[eE][-+]?\d+|[kMGTPmunpf]|)|)/i,multiLineStrings:!0,typeFirstDefinitions:!0,atoms:h("true false null larger smaller equal empty finished"),indentSwitch:!1,styleDefs:!1,hooks:{"@":function(t){return t.eatWhile(/[\w\$_]/),"meta"},'"':function(t,n){return n.tokenize=wr(t.match('""')?"triple":"single"),n.tokenize(t,n)},"`":function(t,n){return!qe||!t.match("`")?!1:(n.tokenize=qe,qe=null,n.tokenize(t,n))},"'":function(t){return t.match(/^(\\[^'\s]+|[^\\'])'/)?"string.special":(t.eatWhile(/[\w\$_\xa1-\uffff]/),"atom")},token:function(t,n,o){if((o=="variable"||o=="type")&&n.prevToken==".")return"variableName.special"}},languageData:{closeBrackets:{brackets:["(","[","{","'",'"','"""']}}});function mn(t){(t.interpolationStack||(t.interpolationStack=[])).push(t.tokenize)}function xr(t){return(t.interpolationStack||(t.interpolationStack=[])).pop()}function hn(t){return t.interpolationStack?t.interpolationStack.length:0}function ut(t,n,o,c){var l=!1;if(n.eat(t))if(n.eat(t))l=!0;else return"string";function d(b,z){for(var O=!1;!b.eol();){if(!c&&!O&&b.peek()=="$")return mn(z),z.tokenize=gn,"string";var L=b.next();if(L==t&&!O&&(!l||b.match(t+t))){z.tokenize=null;break}O=!c&&!O&&L=="\\"}return"string"}return o.tokenize=d,d(n,o)}function gn(t,n){return t.eat("$"),t.eat("{")?n.tokenize=null:n.tokenize=yn,null}function yn(t,n){return t.eatWhile(/[\w_]/),n.tokenize=xr(n),"variable"}var jn=ee({name:"dart",keywords:h("this super static final const abstract class extends external factory implements mixin get native set typedef with enum throw rethrow assert break case continue default in return new deferred async await covariant try catch finally do else for if switch while import library export part of show hide is as extension on yield late required sealed base interface when inline"),blockKeywords:h("try catch finally do else for if switch while"),builtin:h("void bool num int double dynamic var String Null Never"),atoms:h("true false null"),number:/^(?:0x[a-f\d_]+|(?:[\d_]+\.?[\d_]*|\.[\d_]+)(?:e[-+]?[\d_]+)?)/i,hooks:{"@":function(t){return t.eatWhile(/[\w\$_\.]/),"meta"},"'":function(t,n){return ut("'",t,n,!1)},'"':function(t,n){return ut('"',t,n,!1)},r:function(t,n){var o=t.peek();return o=="'"||o=='"'?ut(t.next(),t,n,!0):!1},"}":function(t,n){return hn(n)>0?(n.tokenize=xr(n),null):!1},"/":function(t,n){return t.eat("*")?(n.tokenize=De(1),n.tokenize(t,n)):!1},token:function(t,n,o){if(o=="variable"){var c=RegExp("^[_$]*[A-Z][a-zA-Z0-9_$]*$","g");if(c.test(t.current()))return"type"}}}});function Qe(t){var n=t.statementIndent,o=t.jsonld,c=t.json||o,l=t.typescript,d=t.wordCharacters||/[\w$\xa1-\uffff]/,b=(function(){function e(Y){return{type:Y,style:"keyword"}}var r=e("keyword a"),a=e("keyword b"),f=e("keyword c"),m=e("keyword d"),D=e("operator"),A={type:"atom",style:"atom"};return{if:e("if"),while:r,with:r,else:a,do:a,try:a,finally:a,return:m,break:m,continue:m,new:e("new"),delete:f,void:f,throw:f,debugger:e("debugger"),var:e("var"),const:e("var"),let:e("var"),function:e("function"),catch:e("catch"),for:e("for"),switch:e("switch"),case:e("case"),default:e("default"),in:D,typeof:D,instanceof:D,true:A,false:A,null:A,undefined:A,NaN:A,Infinity:A,this:e("this"),class:e("class"),super:e("atom"),yield:f,export:e("export"),import:e("import"),extends:f,await:f}})(),z=/[+\-*&%=<>!?|~^@]/,O=/^@(context|id|value|language|type|container|list|set|reverse|index|base|vocab|graph)"/;function L(e){for(var r=!1,a,f=!1;(a=e.next())!=null;){if(!r){if(a=="/"&&!f)return;a=="["?f=!0:f&&a=="]"&&(f=!1)}r=!r&&a=="\\"}}var F,K;function T(e,r,a){return F=e,K=a,r}function V(e,r){var a=e.next();if(a=='"'||a=="'")return r.tokenize=ne(a),r.tokenize(e,r);if(a=="."&&e.match(/^\d[\d_]*(?:[eE][+\-]?[\d_]+)?/))return T("number","number");if(a=="."&&e.match(".."))return T("spread","meta");if(/[\[\]{}\(\),;\:\.]/.test(a))return T(a);if(a=="="&&e.eat(">"))return T("=>","operator");if(a=="0"&&e.match(/^(?:x[\dA-Fa-f_]+|o[0-7_]+|b[01_]+)n?/))return T("number","number");if(/\d/.test(a))return e.match(/^[\d_]*(?:n|(?:\.[\d_]*)?(?:[eE][+\-]?[\d_]+)?)?/),T("number","number");if(a=="/")return e.eat("*")?(r.tokenize=Z,Z(e,r)):e.eat("/")?(e.skipToEnd(),T("comment","comment")):un(e,r,1)?(L(e),e.match(/^\b(([gimyus])(?![gimyus]*\2))+\b/),T("regexp","string.special")):(e.eat("="),T("operator","operator",e.current()));if(a=="`")return r.tokenize=Q,Q(e,r);if(a=="#"&&e.peek()=="!")return e.skipToEnd(),T("meta","meta");if(a=="#"&&e.eatWhile(d))return T("variable","property");if(a=="<"&&e.match("!--")||a=="-"&&e.match("->")&&!/\S/.test(e.string.slice(0,e.start)))return e.skipToEnd(),T("comment","comment");if(z.test(a))return(a!=">"||!r.lexical||r.lexical.type!=">")&&(e.eat("=")?(a=="!"||a=="=")&&e.eat("="):/[<>*+\-|&?]/.test(a)&&(e.eat(a),a==">"&&e.eat(a))),a=="?"&&e.eat(".")?T("."):T("operator","operator",e.current());if(d.test(a)){e.eatWhile(d);var f=e.current();if(r.lastType!="."){if(b.propertyIsEnumerable(f)){var m=b[f];return T(m.type,m.style,f)}if(f=="async"&&e.match(/^(\s|\/\*([^*]|\*(?!\/))*?\*\/)*[\[\(\w]/,!1))return T("async","keyword",f)}return T("variable","variable",f)}}function ne(e){return function(r,a){var f=!1,m;if(o&&r.peek()=="@"&&r.match(O))return a.tokenize=V,T("jsonld-keyword","meta");for(;(m=r.next())!=null&&!(m==e&&!f);)f=!f&&m=="\\";return f||(a.tokenize=V),T("string","string")}}function Z(e,r){for(var a=!1,f;f=e.next();){if(f=="/"&&a){r.tokenize=V;break}a=f=="*"}return T("comment","comment")}function Q(e,r){for(var a=!1,f;(f=e.next())!=null;){if(!a&&(f=="`"||f=="$"&&e.eat("{"))){r.tokenize=V;break}a=!a&&f=="\\"}return T("quasi","string.special",e.current())}var H="([{}])";function p(e,r){r.fatArrowAt&&(r.fatArrowAt=null);var a=e.string.indexOf("=>",e.start);if(!(a<0)){if(l){var f=/:\s*(?:\w+(?:<[^>]*>|\[\])?|\{[^}]*\})\s*$/.exec(e.string.slice(e.start,a));f&&(a=f.index)}for(var m=0,D=!1,A=a-1;A>=0;--A){var Y=e.string.charAt(A),te=H.indexOf(Y);if(te>=0&&te<3){if(!m){++A;break}if(--m==0){Y=="("&&(D=!0);break}}else if(te>=3&&te<6)++m;else if(d.test(Y))D=!0;else if(/["'\/`]/.test(Y))for(;;--A){if(A==0)return;var Ne=e.string.charAt(A-1);if(Ne==Y&&e.string.charAt(A-2)!="\\"){A--;break}}else if(D&&!m){++A;break}}D&&!m&&(r.fatArrowAt=A)}}var P={atom:!0,number:!0,variable:!0,string:!0,regexp:!0,this:!0,import:!0,"jsonld-keyword":!0};function N(e,r,a,f,m,D){this.indented=e,this.column=r,this.type=a,this.prev=m,this.info=D,f!=null&&(this.align=f)}function B(e,r){for(var a=e.localVars;a;a=a.next)if(a.name==r)return!0;for(var f=e.context;f;f=f.prev)for(var a=f.vars;a;a=a.next)if(a.name==r)return!0}function q(e,r,a,f,m){var D=e.cc;for(s.state=e,s.stream=m,s.marked=null,s.cc=D,s.style=r,e.lexical.hasOwnProperty("align")||(e.lexical.align=!0);;){var A=D.length?D.pop():c?j:W;if(A(a,f)){for(;D.length&&D[D.length-1].lex;)D.pop()();return s.marked?s.marked:a=="variable"&&B(e,f)?"variableName.local":r}}}var s={state:null,column:null,marked:null,cc:null};function u(){for(var e=arguments.length-1;e>=0;e--)s.cc.push(arguments[e])}function i(){return u.apply(null,arguments),!0}function g(e,r){for(var a=r;a;a=a.next)if(a.name==e)return!0;return!1}function k(e){var r=s.state;if(s.marked="def",r.context){if(r.lexical.info=="var"&&r.context&&r.context.block){var a=_(e,r.context);if(a!=null){r.context=a;return}}else if(!g(e,r.localVars)){r.localVars=new R(e,r.localVars);return}}t.globalVars&&!g(e,r.globalVars)&&(r.globalVars=new R(e,r.globalVars))}function _(e,r){if(r)if(r.block){var a=_(e,r.prev);return a?a==r.prev?r:new I(a,r.vars,!0):null}else return g(e,r.vars)?r:new I(r.prev,new R(e,r.vars),!1);else return null}function y(e){return e=="public"||e=="private"||e=="protected"||e=="abstract"||e=="readonly"}function I(e,r,a){this.prev=e,this.vars=r,this.block=a}function R(e,r){this.name=e,this.next=r}var se=new R("this",new R("arguments",null));function x(){s.state.context=new I(s.state.context,s.state.localVars,!1),s.state.localVars=se}function $(){s.state.context=new I(s.state.context,s.state.localVars,!0),s.state.localVars=null}x.lex=$.lex=!0;function C(){s.state.localVars=s.state.context.vars,s.state.context=s.state.context.prev}C.lex=!0;function S(e,r){var a=function(){var f=s.state,m=f.indented;if(f.lexical.type=="stat")m=f.lexical.indented;else for(var D=f.lexical;D&&D.type==")"&&D.align;D=D.prev)m=D.indented;f.lexical=new N(m,s.stream.column(),e,null,f.lexical,r)};return a.lex=!0,a}function v(){var e=s.state;e.lexical.prev&&(e.lexical.type==")"&&(e.indented=e.lexical.indented),e.lexical=e.lexical.prev)}v.lex=!0;function E(e){function r(a){return a==e?i():e==";"||a=="}"||a==")"||a=="]"?u():i(r)}return r}function W(e,r){return e=="var"?i(S("vardef",r),tt,E(";"),v):e=="keyword a"?i(S("form"),Ze,W,v):e=="keyword b"?i(S("form"),W,v):e=="keyword d"?s.stream.match(/^\s*$/,!1)?i():i(S("stat"),ye,E(";"),v):e=="debugger"?i(E(";")):e=="{"?i(S("}"),$,Pe,v,C):e==";"?i():e=="if"?(s.state.lexical.info=="else"&&s.state.cc[s.state.cc.length-1]==v&&s.state.cc.pop()(),i(S("form"),Ze,W,v,vt)):e=="function"?i(ue):e=="for"?i(S("form"),$,St,W,C,v):e=="class"||l&&r=="interface"?(s.marked="keyword",i(S("form",e=="class"?e:r),Tt,v)):e=="variable"?l&&r=="declare"?(s.marked="keyword",i(W)):l&&(r=="module"||r=="enum"||r=="type")&&s.stream.match(/^\s*\w/,!1)?(s.marked="keyword",r=="enum"?i(Et):r=="type"?i(_t,E("operator"),M,E(";")):i(S("form"),re,E("{"),S("}"),Pe,v,v)):l&&r=="namespace"?(s.marked="keyword",i(S("form"),j,W,v)):l&&r=="abstract"?(s.marked="keyword",i(W)):i(S("stat"),Ur):e=="switch"?i(S("form"),Ze,E("{"),S("}","switch"),$,Pe,v,v,C):e=="case"?i(j,E(":")):e=="default"?i(E(":")):e=="catch"?i(S("form"),x,Fr,W,v,C):e=="export"?i(S("stat"),nn,v):e=="import"?i(S("stat"),on,v):e=="async"?i(W):r=="@"?i(j,W):u(S("stat"),j,E(";"),v)}function Fr(e){if(e=="(")return i(ge,E(")"))}function j(e,r){return yt(e,r,!1)}function X(e,r){return yt(e,r,!0)}function Ze(e){return e!="("?u():i(S(")"),ye,E(")"),v)}function yt(e,r,a){if(s.state.fatArrowAt==s.stream.start){var f=a?bt:kt;if(e=="(")return i(x,S(")"),G(ge,")"),v,E("=>"),f,C);if(e=="variable")return u(x,re,E("=>"),f,C)}var m=a?ke:me;return P.hasOwnProperty(e)?i(m):e=="function"?i(ue,m):e=="class"||l&&r=="interface"?(s.marked="keyword",i(S("form"),rn,v)):e=="keyword c"||e=="async"?i(a?X:j):e=="("?i(S(")"),ye,E(")"),v,m):e=="operator"||e=="spread"?i(a?X:j):e=="["?i(S("]"),ln,v,m):e=="{"?_e(Oe,"}",null,m):e=="quasi"?u(Ce,m):e=="new"?i(Vr(a)):i()}function ye(e){return e.match(/[;\}\)\],]/)?u():u(j)}function me(e,r){return e==","?i(ye):ke(e,r,!1)}function ke(e,r,a){var f=a==!1?me:ke,m=a==!1?j:X;if(e=="=>")return i(x,a?bt:kt,C);if(e=="operator")return/\+\+|--/.test(r)||l&&r=="!"?i(f):l&&r=="<"&&s.stream.match(/^([^<>]|<[^<>]*>)*>\s*\(/,!1)?i(S(">"),G(M,">"),v,f):r=="?"?i(j,E(":"),m):i(m);if(e=="quasi")return u(Ce,f);if(e!=";"){if(e=="(")return _e(X,")","call",f);if(e==".")return i(qr,f);if(e=="[")return i(S("]"),ye,E("]"),v,f);if(l&&r=="as")return s.marked="keyword",i(M,f);if(e=="regexp")return s.state.lastType=s.marked="operator",s.stream.backUp(s.stream.pos-s.stream.start-1),i(m)}}function Ce(e,r){return e!="quasi"?u():r.slice(r.length-2)!="${"?i(Ce):i(ye,Kr)}function Kr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=Q,i(Ce)}function kt(e){return p(s.stream,s.state),u(e=="{"?W:j)}function bt(e){return p(s.stream,s.state),u(e=="{"?W:X)}function Vr(e){return function(r){return r=="."?i(e?$r:Br):r=="variable"&&l?i(Zr,e?ke:me):u(e?X:j)}}function Br(e,r){if(r=="target")return s.marked="keyword",i(me)}function $r(e,r){if(r=="target")return s.marked="keyword",i(ke)}function Ur(e){return e==":"?i(v,W):u(me,E(";"),v)}function qr(e){if(e=="variable")return s.marked="property",i()}function Oe(e,r){if(e=="async")return s.marked="property",i(Oe);if(e=="variable"||s.style=="keyword"){if(s.marked="property",r=="get"||r=="set")return i(Wr);var a;return l&&s.state.fatArrowAt==s.stream.start&&(a=s.stream.match(/^\s*:\s*/,!1))&&(s.state.fatArrowAt=s.stream.pos+a[0].length),i(he)}else{if(e=="number"||e=="string")return s.marked=o?"property":s.style+" property",i(he);if(e=="jsonld-keyword")return i(he);if(l&&y(r))return s.marked="keyword",i(Oe);if(e=="[")return i(j,be,E("]"),he);if(e=="spread")return i(X,he);if(r=="*")return s.marked="keyword",i(Oe);if(e==":")return u(he)}}function Wr(e){return e!="variable"?u(he):(s.marked="property",i(ue))}function he(e){if(e==":")return i(X);if(e=="(")return u(ue)}function G(e,r,a){function f(m,D){if(a?a.indexOf(m)>-1:m==","){var A=s.state.lexical;return A.info=="call"&&(A.pos=(A.pos||0)+1),i(function(Y,te){return Y==r||te==r?u():u(e)},f)}return m==r||D==r?i():a&&a.indexOf(";")>-1?u(e):i(E(r))}return function(m,D){return m==r||D==r?i():u(e,f)}}function _e(e,r,a){for(var f=3;f<arguments.length;f++)s.cc.push(arguments[f]);return i(S(r,a),G(e,r),v)}function Pe(e){return e=="}"?i():u(W,Pe)}function be(e,r){if(l){if(e==":")return i(M);if(r=="?")return i(be)}}function Hr(e,r){if(l&&(e==":"||r=="in"))return i(M)}function wt(e){if(l&&e==":")return s.stream.match(/^\s*\w+\s+is\b/,!1)?i(j,Gr,M):i(M)}function Gr(e,r){if(r=="is")return s.marked="keyword",i()}function M(e,r){if(r=="keyof"||r=="typeof"||r=="infer"||r=="readonly")return s.marked="keyword",i(r=="typeof"?X:M);if(e=="variable"||r=="void")return s.marked="type",i(oe);if(r=="|"||r=="&")return i(M);if(e=="string"||e=="number"||e=="atom")return i(oe);if(e=="[")return i(S("]"),G(M,"]",","),v,oe);if(e=="{")return i(S("}"),Xe,v,oe);if(e=="(")return i(G(et,")"),Qr,oe);if(e=="<")return i(G(M,">"),M);if(e=="quasi")return u(Ye,oe)}function Qr(e){if(e=="=>")return i(M)}function Xe(e){return e.match(/[\}\)\]]/)?i():e==","||e==";"?i(Xe):u(Te,Xe)}function Te(e,r){if(e=="variable"||s.style=="keyword")return s.marked="property",i(Te);if(r=="?"||e=="number"||e=="string")return i(Te);if(e==":")return i(M);if(e=="[")return i(E("variable"),Hr,E("]"),Te);if(e=="(")return u(xe,Te);if(!e.match(/[;\}\)\],]/))return i()}function Ye(e,r){return e!="quasi"?u():r.slice(r.length-2)!="${"?i(Ye):i(M,Jr)}function Jr(e){if(e=="}")return s.marked="string.special",s.state.tokenize=Q,i(Ye)}function et(e,r){return e=="variable"&&s.stream.match(/^\s*[?:]/,!1)||r=="?"?i(et):e==":"?i(M):e=="spread"?i(et):u(M)}function oe(e,r){if(r=="<")return i(S(">"),G(M,">"),v,oe);if(r=="|"||e=="."||r=="&")return i(M);if(e=="[")return i(M,E("]"),oe);if(r=="extends"||r=="implements")return s.marked="keyword",i(M);if(r=="?")return i(M,E(":"),M)}function Zr(e,r){if(r=="<")return i(S(">"),G(M,">"),v,oe)}function Re(){return u(M,Xr)}function Xr(e,r){if(r=="=")return i(M)}function tt(e,r){return r=="enum"?(s.marked="keyword",i(Et)):u(re,be,ce,en)}function re(e,r){if(l&&y(r))return s.marked="keyword",i(re);if(e=="variable")return k(r),i();if(e=="spread")return i(re);if(e=="[")return _e(Yr,"]");if(e=="{")return _e(xt,"}")}function xt(e,r){return e=="variable"&&!s.stream.match(/^\s*:/,!1)?(k(r),i(ce)):(e=="variable"&&(s.marked="property"),e=="spread"?i(re):e=="}"?u():e=="["?i(j,E("]"),E(":"),xt):i(E(":"),re,ce))}function Yr(){return u(re,ce)}function ce(e,r){if(r=="=")return i(X)}function en(e){if(e==",")return i(tt)}function vt(e,r){if(e=="keyword b"&&r=="else")return i(S("form","else"),W,v)}function St(e,r){if(r=="await")return i(St);if(e=="(")return i(S(")"),tn,v)}function tn(e){return e=="var"?i(tt,we):e=="variable"?i(we):u(we)}function we(e,r){return e==")"?i():e==";"?i(we):r=="in"||r=="of"?(s.marked="keyword",i(j,we)):u(j,we)}function ue(e,r){if(r=="*")return s.marked="keyword",i(ue);if(e=="variable")return k(r),i(ue);if(e=="(")return i(x,S(")"),G(ge,")"),v,wt,W,C);if(l&&r=="<")return i(S(">"),G(Re,">"),v,ue)}function xe(e,r){if(r=="*")return s.marked="keyword",i(xe);if(e=="variable")return k(r),i(xe);if(e=="(")return i(x,S(")"),G(ge,")"),v,wt,C);if(l&&r=="<")return i(S(">"),G(Re,">"),v,xe)}function _t(e,r){if(e=="keyword"||e=="variable")return s.marked="type",i(_t);if(r=="<")return i(S(">"),G(Re,">"),v)}function ge(e,r){return r=="@"&&i(j,ge),e=="spread"?i(ge):l&&y(r)?(s.marked="keyword",i(ge)):l&&e=="this"?i(be,ce):u(re,be,ce)}function rn(e,r){return e=="variable"?Tt(e,r):je(e,r)}function Tt(e,r){if(e=="variable")return k(r),i(je)}function je(e,r){if(r=="<")return i(S(">"),G(Re,">"),v,je);if(r=="extends"||r=="implements"||l&&e==",")return r=="implements"&&(s.marked="keyword"),i(l?M:j,je);if(e=="{")return i(S("}"),ae,v)}function ae(e,r){if(e=="async"||e=="variable"&&(r=="static"||r=="get"||r=="set"||l&&y(r))&&s.stream.match(/^\s+#?[\w$\xa1-\uffff]/,!1))return s.marked="keyword",i(ae);if(e=="variable"||s.style=="keyword")return s.marked="property",i(Fe,ae);if(e=="number"||e=="string")return i(Fe,ae);if(e=="[")return i(j,be,E("]"),Fe,ae);if(r=="*")return s.marked="keyword",i(ae);if(l&&e=="(")return u(xe,ae);if(e==";"||e==",")return i(ae);if(e=="}")return i();if(r=="@")return i(j,ae)}function Fe(e,r){if(r=="!"||r=="?")return i(Fe);if(e==":")return i(M,ce);if(r=="=")return i(X);var a=s.state.lexical.prev,f=a&&a.info=="interface";return u(f?xe:ue)}function nn(e,r){return r=="*"?(s.marked="keyword",i(rt,E(";"))):r=="default"?(s.marked="keyword",i(j,E(";"))):e=="{"?i(G(Nt,"}"),rt,E(";")):u(W)}function Nt(e,r){if(r=="as")return s.marked="keyword",i(E("variable"));if(e=="variable")return u(X,Nt)}function on(e){return e=="string"?i():e=="("?u(j):e=="."?u(me):u(Ke,It,rt)}function Ke(e,r){return e=="{"?_e(Ke,"}"):(e=="variable"&&k(r),r=="*"&&(s.marked="keyword"),i(an))}function It(e){if(e==",")return i(Ke,It)}function an(e,r){if(r=="as")return s.marked="keyword",i(Ke)}function rt(e,r){if(r=="from")return s.marked="keyword",i(j)}function ln(e){return e=="]"?i():u(G(X,"]"))}function Et(){return u(S("form"),re,E("{"),S("}"),G(sn,"}"),v,v)}function sn(){return u(re,ce)}function cn(e,r){return e.lastType=="operator"||e.lastType==","||z.test(r.charAt(0))||/[,.]/.test(r.charAt(0))}function un(e,r,a){return r.tokenize==V&&/^(?:operator|sof|keyword [bcd]|case|new|export|default|spread|[\[{}\(,;:]|=>)$/.test(r.lastType)||r.lastType=="quasi"&&/\{\s*$/.test(e.string.slice(0,e.pos-(a||0)))}return{name:t.name,startState:function(e){var r={tokenize:V,lastType:"sof",cc:[],lexical:new N(-e,0,"block",!1),localVars:t.localVars,context:t.localVars&&new I(null,null,!1),indented:0};return t.globalVars&&typeof t.globalVars=="object"&&(r.globalVars=t.globalVars),r},token:function(e,r){if(e.sol()&&(r.lexical.hasOwnProperty("align")||(r.lexical.align=!1),r.indented=e.indentation(),p(e,r)),r.tokenize!=Z&&e.eatSpace())return null;var a=r.tokenize(e,r);return F=="comment"?a:(r.lastType=F=="operator"&&(K=="++"||K=="--")?"incdec":F,q(r,a,F,K,e))},indent:function(e,r,a){if(e.tokenize==Z||e.tokenize==Q)return null;if(e.tokenize!=V)return 0;var f=r&&r.charAt(0),m=e.lexical,D;if(!/^\s*else\b/.test(r))for(var A=e.cc.length-1;A>=0;--A){var Y=e.cc[A];if(Y==v)m=m.prev;else if(Y!=vt&&Y!=C)break}for(;(m.type=="stat"||m.type=="form")&&(f=="}"||(D=e.cc[e.cc.length-1])&&(D==me||D==ke)&&!/^[,\.=+\-*:?[\(]/.test(r));)m=m.prev;n&&m.type==")"&&m.prev.type=="stat"&&(m=m.prev);var te=m.type,Ne=f==te;return te=="vardef"?m.indented+(e.lastType=="operator"||e.lastType==","?m.info.length+1:0):te=="form"&&f=="{"?m.indented:te=="form"?m.indented+a.unit:te=="stat"?m.indented+(cn(e,r)?n||a.unit:0):m.info=="switch"&&!Ne&&t.doubleIndentSwitch!=!1?m.indented+(/^(?:case|default)\b/.test(r)?a.unit:2*a.unit):m.align?m.column+(Ne?0:1):m.indented+(Ne?0:a.unit)},languageData:{indentOnInput:/^\s*(?:case .*?:|default:|\{|\})$/,commentTokens:c?void 0:{line:"//",block:{open:"/*",close:"*/"}},closeBrackets:{brackets:["(","[","{","'",'"',"`"]},wordChars:"$"}}}var Kn=Qe({name:"javascript"}),Vn=Qe({name:"json",json:!0}),Bn=Qe({name:"json",jsonld:!0}),vr=Qe({name:"typescript",typescript:!0});var dt=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}]/g,Ae=new RegExp(dt.source.replace("[{}]","[{}()[\\]]"),"g");function Sr(t,n){return n?bn(t):kn(t)}function kn(t){for(let n of["solve","main"]){let o=new RegExp("\\b"+n+"\\s*\\([^;{}]*?\\)[^;{}()=]*\\{").exec(t);if(!o)continue;let c=o.index+o[0].length;dt.lastIndex=c;let l=1,d=-1,b;for(;l&&(b=dt.exec(t));)b[0]==="{"?l++:b[0]==="}"&&!--l&&(d=b.index);if(!(d<0))return _r(t,c,d)}return-1}function bn(t){for(let n of["solve","main"]){let o=new RegExp("^([ \\t]*)def\\s+"+n+"\\s*\\(.*$","m").exec(t);if(!o)continue;let c=o.index+o[0].length,l=c;for(let d of t.slice(c+1).split(`
`)){if(d.trim()&&d.length-d.trimStart().length<=o[1].length)break;l+=d.length+1}return _r(t,c,Math.min(l,t.length))}return-1}function _r(t,n,o){let c=n,l=-1,d=-1,b=t.slice(n,o).split(`
`);for(let z=0;z<b.length;z++){let O=b[z],L=c+O.length;(z&&z<b.length-1||z&&O.trim())&&(O.trim()?/^\s*(return\b|pass\s*$)/.test(O)||(l=c+O.trimEnd().length):O&&d<0&&(d=L)),c=L+1}return d>=0?d:l>=0?l:n}var Tr=J.domEventHandlers({beforeinput(t,n){if(t.inputType!=="insertText"||!t.data||t.isComposing||n.composing||!t.cancelable||n.state.readOnly)return!1;t.preventDefault();let{from:o,to:c}=n.state.selection.main,l=()=>n.state.update(n.state.replaceSelection(t.data),{userEvent:"input.type",scrollIntoView:!0});return n.state.facet(J.inputHandler).some(d=>d(n,o,c,t.data,l))||n.dispatch(l()),!0}});function wn(t,n){let o=[];Ae.lastIndex=0;for(let l;(l=Ae.exec(t))&&l.index<n;)l[0]==="{"||l[0]==="("||l[0]==="["?o.push(l):(l[0]==="}"||l[0]===")"||l[0]==="]")&&o.pop();let c=o.at(-1);return{at:c?c.index:-1,loose:!!(c&&c[0]!=="{")}}function xn(t){let n=0;Ae.lastIndex=0;for(let o;o=Ae.exec(t);)if(o[0]==="{")n++;else if(o[0]==="}"&&--n<0)return!1;return!n}var Nr=nt.high(J.inputHandler.of((t,n,o,c)=>{if(c!=="}"||n!==o||t.state.selection.ranges.length>1)return!1;let{doc:l}=t.state,d=l.lineAt(n);if(d.text.trim()||d.number===l.lines)return!1;let b=l.line(d.number+1),z=b.text.search(/\S/);return b.text[z]!=="}"||!xn(l.toString())?!1:(t.dispatch({changes:{from:d.from,to:b.from},selection:{anchor:d.from+z+1},scrollIntoView:!0,userEvent:"input.type"}),!0)})),vn=/^\s*(case\b|default\s*:|public\s*:|private\s*:|protected\s*:)/,Ir=Kt.of((t,n)=>{let{doc:o}=t.state,c=o.lineAt(n),l=/^\s*\}/.test(t.textAfterPos(n));if(!l){let L=t.lineAt(n,-1),F=L.from<n?L.text.slice(0,n-L.from):"";for(let K=c.number-1;!F.trim()&&K>0;K--)F=o.line(K).text;if(!/[;}]\s*(\/\/.*)?$/.test(F))return}let d=o.toString(),{at:b,loose:z}=wn(d,n);if(b<0||z)return;let O=o.lineAt(b);if(l)return t.lineIndent(O.from);for(let L=O.number+1;L<=o.lines&&o.line(L).from<n;L++){let F=o.line(L);if(F.text.trim())return vn.test(F.text)||/^\s*[#}]/.test(F.text)?void 0:t.lineIndent(F.from)}}),pt=new WeakMap,Er=nt.high(J.inputHandler.of((t,n,o,c)=>{let l=pt.get(t);if(pt.delete(t),n!==o||c.length!==1||t.state.selection.ranges.length>1)return!1;let d=l?.at===n?l.count:0;if(c===" ")return pt.set(t,{at:n+1,count:d+1}),!1;let b=t.state.doc.lineAt(n),z=n-b.from,O=Bt(t.state);return!d||d===z||d%O||/\S/.test(b.text.slice(0,z))||b.text.slice(0,z).includes("	")?!1:(t.dispatch({changes:{from:b.from,to:n,insert:" ".repeat(d)+c},selection:{anchor:b.from+d+1},scrollIntoView:!0,userEvent:"input.type"}),!0)}));var Dr=/Mac/.test(navigator.platform),zr=1e3,mt=!1,Lr=new WeakMap;function ht(t,n=!0){ir(t),Lr.get(t)?.(n)}function ie(t,n={},...o){let c=document.createElement(t);for(let[l,d]of Object.entries(n))l in c?c[l]=d:c.setAttribute(l,d);return c.append(...o),c}function Sn(t){let n=$e(t.state),o=(p,P,N)=>ie("input",{type:"text",placeholder:p,"aria-label":p,value:P,spellcheck:!1,autocomplete:"off",...N?{"main-field":"true"}:{}}),c=o("Find",n.search,!0),l=o("Replace with",n.replace),d=ie("output",{className:"cm-find-count","aria-live":"polite"}),b=(p,P,N)=>{let B=ie("button",{type:"button",title:P,"aria-label":P,"aria-pressed":String(N),className:"cm-find-flag"},p);return B.onclick=()=>{B.setAttribute("aria-pressed",String(B.getAttribute("aria-pressed")!=="true")),T()},B},z=b("Aa","Match case",n.caseSensitive),O=b("ab","Whole word",n.wholeWord),L=b(".*","Regular expression",n.regexp),F=p=>p.getAttribute("aria-pressed")==="true",K=(p,P,N)=>{let B=ie("button",{type:"button",title:P,"aria-label":P},p);return B.onclick=()=>{N(t),V()},B};function T(){let p=new tr({search:c.value,replace:l.value,caseSensitive:F(z),wholeWord:F(O),regexp:F(L)});p.eq($e(t.state))||t.dispatch({effects:ot.of(p)}),V()}function V(){let p=$e(t.state);if(H.classList.remove("cm-find-none"),!p.search)return d.textContent="",0;if(!p.valid)return d.textContent="Bad pattern",H.classList.add("cm-find-none"),0;let{from:P,to:N}=t.state.selection.main,B=p.getCursor(t.state),q=0,s=0;for(let u=B.next();!u.done&&q<zr;u=B.next())q++,u.value.from===P&&u.value.to===N&&(s=q);return d.textContent=q?(s?s+" of ":"")+q+(q===zr?"+":"")+(s?"":q===1?" match":" matches"):"No matches",H.classList.toggle("cm-find-none",!q),q}let ne=ie("button",{type:"button",className:"cm-find-more",title:Dr?"Replace (\u2318\u2325F)":"Replace (Ctrl+H)","aria-label":"Show replace"},"\u203A"),Z=ie("div",{className:"cm-find-row cm-find-second"},ie("span",{className:"cm-find-field"},l),K("Replace","Replace this match",st),K("Replace all","Replace every match",p=>{let P=V();P&&nr(p)&&p.dom.dispatchEvent(new CustomEvent("verd:replaced",{bubbles:!0,detail:{total:P,text:l.value}}))}));function Q(p,P){mt=p,Z.hidden=!p,ne.setAttribute("aria-expanded",String(p)),P&&(p?l:c).focus()}ne.onclick=()=>Q(Z.hidden,!0);let H=ie("div",{className:"cm-find",role:"search","aria-label":"Find and replace"},ie("div",{className:"cm-find-row"},ne,ie("span",{className:"cm-find-field"},c,z,O,L),d,K("\u2191","Previous match (Shift+Enter)",lt),K("\u2193","Next match (Enter)",at),K("\u2715","Close (Esc)",p=>{ve(p),p.focus()})),Z);return Q(mt),Lr.set(t,p=>Q(!0,p)),c.oninput=l.oninput=T,H.onkeydown=p=>{if(Dr?p.metaKey&&p.altKey&&p.code==="KeyF":p.ctrlKey&&p.key.toLowerCase()==="h")return p.preventDefault(),p.stopPropagation(),Q(!0,!0);p.key==="Escape"?(p.preventDefault(),p.stopPropagation(),ve(t),t.focus()):p.key==="Tab"&&!p.shiftKey&&p.target===c&&mt?(p.preventDefault(),l.focus(),l.select()):p.key==="Enter"&&!p.ctrlKey&&!p.metaKey&&p.target.tagName==="INPUT"&&(p.preventDefault(),(p.target===l?st:p.shiftKey?lt:at)(t),V())},{dom:H,top:!0,mount(){c.select(),V()},update(p){(p.docChanged||p.selectionSet)&&V();for(let P of p.transactions)for(let N of P.effects)N.is(ot)&&N.value.search!==c.value&&(c.value=N.value.search,V())}}}var Mr=er({top:!0,createPanel:Sn});var Ar=zt.define(),gt=class extends Mt{constructor(n,o,c){super(),this.severity=n,this.text=o,this.old=c}eq(n){return n.old===this.old&&n.severity===this.severity&&n.text===this.text}toDOM(){let n=document.createElement("div");return n.className="cm-diag cm-diag-"+(this.old?"old":this.severity),n.setAttribute("role","note"),n.textContent=this.text,n}},Je=class extends Pt{constructor(n){super(),this.elementClass="cm-diag-number cm-diag-"+n}},_n={error:new Je("error"),warning:new Je("warning")},Tn=Dt.define({create:()=>[],update(t,n){for(let o of n.effects)if(o.is(Ar))return o.value;return!n.docChanged||!t.length?t:t.map(o=>{let c=n.startState.doc.lineAt(o.from),l=o.old||!!n.changes.touchesRange(c.from,c.to);return{...o,old:l,from:n.newDoc.lineAt(n.changes.mapPos(o.from,-1)).from}}).filter(o=>!o.old||n.newDoc.lineAt(o.from).length)},provide:t=>[J.decorations.compute([t],n=>{let o=[];for(let c of n.field(t)){let l=n.doc.lineAt(c.from);c.old||o.push(Be.line({class:"cm-diag-line cm-diag-"+c.severity}).range(l.from)),o.push(Be.widget({widget:new gt(c.severity,c.message,c.old),block:!0,side:1}).range(l.to))}return Be.set(o,!0)}),Rt.compute([t],n=>Lt.of(n.field(t).filter(o=>!o.old).map(o=>_n[o.severity].range(o.from)),!0))]}),Cr=Tn;function Or(t,n){let o=new Map;for(let l of n){if(!(l.line>=1)||l.line>t.doc.lines)continue;let d=l.severity==="warning"?"warning":"error",b=o.get(l.line);b?.message.split(`
`).includes(String(l.message))||(b?(b.message.length<600&&(b.message+=`
`+l.message),d==="error"&&(b.severity=d)):o.set(l.line,{from:t.doc.line(l.line).from,severity:d,message:String(l.message),column:l.column}))}let c=[...o.values()].sort((l,d)=>l.from-d.from);return{effect:Ar.of(c),first:c.find(l=>l.severity==="error")||c[0]}}var Nn=new Set(["c","cpp","cc","cxx","h","hpp","java","cs","js","ts","kt","rs","go"]),Se=()=>import("./cm-cpp-B5LF5LBE.js"),Pr={c:Se,cpp:Se,cc:Se,cxx:Se,h:Se,hpp:Se,py:()=>import("./cm-python-2LRXFBYA.js"),java:()=>import("./cm-java-WCCP2WQB.js"),rs:()=>import("./cm-rust-35DFBMG6.js"),go:()=>import("./cm-go-EQQZ7DAU.js"),js:()=>import("./cm-javascript-4QZKJVJL.js")},Rr={c:gr,cs:yr,kt:br,ts:vr},pe=(t,n,o)=>({tag:t,color:"var(--syn-"+n+")",...o}),In=Ut.define([pe([w.keyword,w.modifier,w.controlKeyword,w.definitionKeyword,w.moduleKeyword,w.operatorKeyword,w.self],"kw"),pe([w.typeName,w.className,w.namespace,w.standard(w.typeName)],"type"),pe([w.function(w.variableName),w.function(w.propertyName),w.function(w.definition(w.variableName)),w.macroName,w.standard(w.variableName)],"fn"),pe([w.string,w.character,w.special(w.string),w.regexp,w.escape],"str"),pe([w.number,w.bool,w.null,w.atom],"num"),pe([w.meta,w.processingInstruction,w.annotation],"meta"),pe(w.comment,"com",{fontStyle:"italic"}),pe([w.operator,w.definitionOperator,w.compareOperator,w.arithmeticOperator,w.logicOperator,w.updateOperator],"op"),{tag:[w.punctuation,w.separator,w.bracket],color:"var(--quiet)"},{tag:[w.variableName,w.propertyName],color:"var(--ink)"}]);function jr({wrap:t,relative:n,brackets:o=!0,indent:c="4"}){let l=c==="tab";return[jt(n?{formatNumber:(d,b)=>{if(d>b.doc.lines)return String(d);let z=b.doc.lineAt(b.selection.main.head).number;return String(d===z?d:Math.abs(d-z))}}:{}),t?J.lineWrapping:[],o?[ar(),Nr]:[],Vt.of(l?"	":" ".repeat(Number(c))),Ve.tabSize.of(l?4:Number(c))]}var En=J.editorAttributes.compute(["selection"],t=>t.selection.ranges.some(n=>!n.empty)?{class:"cm-selecting"}:{});function hi(t,{source:n,path:o,onChange:c,onSave:l,onPosition:d,onRun:b,onReview:z,onQuit:O,onMode:L,look:F={},line:K=1,left:T}){let V=new Ie,ne=new Ie,Z=new Ie,Q=new Ie,H=o.split(".").pop(),p=()=>Rr[H]?Ht.define(Rr[H]):[],P=n.replace(/\r\n?/g,`
`),N=[ne.of([]),Z.of([]),V.of(jr(F)),Mr,Ft(),Ot(),Tr,Er,Nn.has(H)?Ir:[],Gt({minDepth:5e3}),Ct(),En,Yt(),Wt(),$t(),Q.of(Pr[H]?[]:p()),qt(In),Cr,At.of([{key:"Escape",run:ve},...lr,...Zt,...Jt,...or,Xt,{key:"Mod-h",mac:"Mod-Alt-f",run:x=>(ht(x),!0)}]),J.contentAttributes.of({"aria-label":"Solution source. Escape then Tab moves focus out of the editor.","aria-multiline":"true",spellcheck:"false",autocapitalize:"off",autocorrect:"off"}),J.updateListener.of(x=>{if(x.docChanged&&c(x.state.doc),x.docChanged||x.selectionSet){s(x.state);let $=x.view.scrollDOM,{head:C}=x.state.selection.main;$.scrollLeft&&(C-x.state.doc.lineAt(C).from+8)*x.view.defaultCharacterWidth<$.clientWidth-60&&requestAnimationFrame(()=>$.scrollLeft=0)}})],B=T?.state.doc===P,q=B?Ve.fromJSON(T.state,{extensions:N},{history:it}):Ve.create({doc:P,extensions:N});function s(x){if(!d)return;let $=x.selection.main.head,C=x.doc.lineAt($);d(C.number,$-C.from+1)}let u=new J({parent:t,state:q}),i=!1;Pr[H]?.().then(({grammar:x})=>{i||u.dispatch({effects:Q.reconfigure(x())})},()=>{i||u.dispatch({effects:Q.reconfigure(p())})});let g=K>1&&K<=q.doc.lines?q.doc.line(K).to:Sr(P,H==="py");B&&!(K>1)?requestAnimationFrame(()=>{i||(u.scrollDOM.scrollTop=T.top)}):g>=0&&u.dispatch({selection:{anchor:g},effects:J.scrollIntoView(g,{y:"center"})}),s(u.state);let k=B&&T.steps||[],_=0,y=0,I,R,se=[];return{doc:()=>u.state.doc,focus:()=>u.focus(),look(x){u.dispatch({effects:V.reconfigure(jr(x))}),u.requestMeasure()},undo(){Qt(u)},leave:()=>({state:u.state.toJSON({history:it}),top:u.scrollDOM.scrollTop,steps:k,vim:R?R.remember(u):T?.vim}),type(x){u.dispatch(u.state.replaceSelection(x),{userEvent:"input.type",scrollIntoView:!0})},find(){rr(u.state)?(ve(u),u.focus()):ht(u,!1)},diagnostics(x){let{effect:$,first:C}=Or(u.state,x||[]);u.dispatch({effects:C?[$,J.scrollIntoView(C.from,{y:"center"})]:$})},goto(x,$=1){if(!(x>=1)||x>u.state.doc.lines)return;let C=u.state.doc.line(x),S=Math.min(C.to,C.from+Math.max(0,$-1));u.dispatch({selection:{anchor:S},effects:J.scrollIntoView(S,{y:"center"})}),u.focus()},remap(x){se=x,R?.remap(se)},async vim(x){let $=++_,C=x&&await import("./cm-vim-HMWJ335T.js");$===_&&(R=C,R?.remap?.(se),u.dispatch({effects:ne.reconfigure(R?R.bindings(u,{save:l,run:b,submit:z,quit:O},k):[])}),R&&(T?.vim&&R.recall(u,B?T.vim:{registers:T.vim.registers}),R.watch(u,L||(()=>{}))))},async intelligence(x){let $=++y;if(I?.disconnect(),I=void 0,u.dispatch({effects:Z.reconfigure([])}),!["manual","auto"].includes(x.mode))return;let{connect:C}=await import("./cm-intelligence-ZMAFINVV.js");$===y&&(I=C(u,x),u.dispatch({effects:Z.reconfigure(I.extensions)}))},command(x){return I?.command(x)},destroy(){i=!0,++_,++y,I?.disconnect(),u.destroy()}}}export{hi as createView};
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
