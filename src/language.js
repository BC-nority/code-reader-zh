// Rule-based reading hints. Unknown identifiers and quoted text remain unchanged.
function language(){
  const words=Object.create(null),parts=Object.create(null),methods=new Set();
  function load(target,text){
    for(const pair of text.trim().split(/\s+/)){
      const i=pair.indexOf(':');
      target[pair.slice(0,i)]=pair.slice(i+1);
    }
  }
  load(parts,` 
  item:物品 count:数量 name:名称 index:索引 value:值 id:编号 key:键 type:类型 result:结果 total:总额 sum:总和 amount:金额 currency:货币
  shipping:运送 shippingfee:运费 fee:费用 cost:成本 price:价格 pay:支付 paid:已支付 order:订单 cart:购物车 goods:商品 product:商品
  discount:折扣 rate:比率 tax:税额 limit:上限 min:最小值 max:最大值 low:低 high:高 level:等级 size:大小 length:长度 width:宽度 height:高度
  get:获取 read:读取 write:写入 set:设置 add:添加 remove:移除 delete:删除 create:创建 update:更新 put:放入 fetch:获取 format:格式化
  move:移动 copy:复制 send:发送 receive:接收 post:提交 input:输入 output:输出 open:打开 close:关闭 save:保存 load:加载 run:运行
  calc:计算 calculate:计算 compute:计算 convert:转换 build:构建 generate:生成 make:生成 change:更改 show:显示 hide:隐藏 render:渲染
  check:检查 validate:验证 parse:解析 find:查找 search:搜索 replace:替换 clear:清空 reset:重置 init:初始化 fill:填充 draw:绘制
  start:开始 stop:停止 end:结束 begin:起始 next:下一个 last:最后一个 prev:上一个 previous:上一个 current:当前 old:旧 new:新
  is:是否为 has:有 can:可以 should:应该 with:含 without:不含 empty:空 valid:有效 visible:可见 active:活跃 enabled:启用 selected:已选
  user:用户 users:用户列表 member:会员 customer:顾客 account:账户 profile:资料 email:邮箱 username:用户名 password:密码 login:登录
  admin:管理员 role:角色 student:学生 teacher:老师 age:年龄 first:首个 full:完整 other:其他 city:城市 address:地址 info:信息
  game:游戏 player:玩家 score:分数 scores:分数列表 point:点 points:积分 bonus:奖励 reward:奖励 win:胜利 life:生命 health:生命值
  damage:伤害 power:力量 speed:速度 position:位置 direction:方向 target:目标 distance:距离 angle:角度 color:颜色 red:红 green:绿 blue:蓝
  time:时间 date:日期 year:年 month:月 day:日 hour:小时 minute:分钟 second:秒 seconds:秒 now:现在 timer:计时器 delay:延时
  list:列表 array:数组 dict:字典 map:映射 data:数据 node:节点 tree:树 file:文件 files:文件列表 path:路径 folder:文件夹 line:行
  row:行 column:列 table:表 page:页面 pageindex:页码 offset:偏移量 range:范围 step:步长 left:左 right:右 head:头部 tail:尾部
  string:字符串 text:文本 number:数字 numbers:数字列表 word:单词 words:词表 title:标题 label:标签 content:内容 message:消息 msg:消息
  status:状态 state:状态 response:响应 request:请求 error:错误 success:成功 code:代码 url:网址 link:链接 api:接口 config:配置
  handle:处理 click:点击 event:事件 button:按钮 form:表单 option:选项 options:选项集 image:图片 screen:屏幕 view:视图
  random:随机 test:测试 main:主程序 example:示例 hello:你好 world:世界 class:类 function:函数 method:方法 argument:参数
  base:基础 default:默认 free:免费 final:最终 totalprice:总价 quantity:数量 subtotal:小计 unit:单价 extra:额外 remaining:剩余
  source:来源 dest:目标 filter:筛选 sort:排序 append:追加 split:拆分 join:合并 from:从 by:按 to:到 for:用于 at:位置 on:响应
  `);
  load(words,`
  internal:内部 int:整数 bool:布尔值 if:如果 return:返回 true:真 false:假 null:空值 public:公开 private:私有 protected:受保护 sealed:不可继承 partial:分部 static:静态 const:常量 readonly:只读 var:自动推断 void:无返回值 float:浮点数 double:双精度数 string:字符串 char:字符 decimal:十进制数 long:长整数 uint:无符号整数 byte:字节 short:短整数 using:引用 namespace:命名空间 class:类 enum:枚举 struct:结构体 interface:接口 new:新建 this:自身 base:基类 in:在 out:输出 ref:引用参数 for:循环 foreach:逐个遍历 while:当 do:执行 else:否则 switch:按值分支 case:分支 default:默认 break:跳出 continue:继续下一轮 is:是 as:转为 and:且 or:或 not:非 throw:抛出 try:尝试 catch:捕获 finally:最终执行 checked:检查溢出 override:重写 virtual:可重写 abstract:抽象 event:事件 get:读取 set:设置 yield:挂起 async:异步 await:等待 delegate:委托 nameof:名称 typeof:类型 params:可变参数 object:对象 import:导入 export:导出 function:函数 let:变量 def:定义函数 elif:否则如果 pass:跳过 None:空值 True:真 False:假 console:控制台 print:打印 log:输出 void:无返回值
!=:不等于 ==:等于 >:大于 <:小于 >=:大于等于 <=:小于等于 &&:并且 ||:或者 !:取反 =:赋值为 =>:映射到 ++:增加一 --:减少一 +=:加上并保存 -=:减去并保存 *=:乘以并保存 /=:除以并保存 +:加上 -:减去 *:乘以 /:除以 %:求余 ??:为空时取 ?.:非空时访问 <<:左移 >>:右移 &:按位与 |:按位或
  ===:严格等于 !==:严格不等于 **:乘方 //:整除 %=:求余并保存 **=:乘方并保存 //=:整除并保存 typeof:获取类型 undefined:未定义
  from:从 of:取自 assert:断言 except:捕获异常 raise:抛出异常 lambda:匿名函数 global:全局变量 with:使用 del:删除 range:生成范围
  len:取长度 str:字符串 list:列表 dict:字典 enumerate:枚举序号 zip:配对 map:映射 filter:筛选 sum:求和 abs:绝对值 round:四舍五入
  min:取较小值 max:取较大值 sorted:排序 reversed:反转 input:输入 append:追加 push:追加 pop:弹出 reduce:归约 find:查找
  includes:包含 indexOf:查找位置 join:连接 slice:截取 split:拆分 trim:去除首尾空白 replace:替换 keys:键集合 values:值集合
  Math:数学工具 Array:数组 Object:对象 String:字符串 Number:数值 Boolean:布尔值 Date:日期 JSON:JSON数据 List:列表 Dictionary:字典
  Min:取较小值 Max:取较大值 Add:添加 Remove:移除 Count:数量 Length:长度 Console:控制台 WriteLine:输出一行 Math.min:取较小值 Math.max:取较大值
  Math.floor:向下取整 Math.ceil:向上取整 Math.round:四舍五入 Math.Min:取较小值 Math.Max:取较大值 Console.WriteLine:输出一行 console.log:输出
  `);
  const keyword=/^(?:internal|int|bool|if|return|true|false|null|public|private|protected|sealed|partial|static|const|readonly|var|void|float|double|string|char|decimal|long|uint|byte|short|using|namespace|class|enum|struct|interface|new|this|base|in|out|ref|for|foreach|while|do|else|switch|case|default|break|continue|is|as|and|or|not|throw|try|catch|finally|override|virtual|abstract|event|get|set|yield|async|await|delegate|import|export|function|let|def|from|True|False|None|elif|pass|lambda|with|raise|except)$/;
  const common=/\$?@?"(?:""|\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|(?:0x[\da-fA-F]+|(?:\d*\.)?\d+(?:[eE][+-]?\d+)?)[fFdDuUlL]*|[a-zA-Z_$][\w$]*|!==|===|\*\*=|\*\*|!=|=>|&&|\|\||[-+*\/%&|=<>]=|\+\+|--|<<|>>|\?\?|\?\.|\s+|./gu;
  const slash=new RegExp(String.raw`\/\/.*|\/\*.*?(?:\*\/|$)|`+common.source,'gu');
  const hash=new RegExp(String.raw`#.*|\/\/=?|`+common.source,'gu');
  const python=lang=>['Python','GDScript'].includes(lang);
  function translate(w){
    if(Object.hasOwn(words,w))return words[w];
    if(!/^[a-zA-Z_]\w*$/.test(w)||w.length<2||w.length>160)return w;
    const tokens=w.match(/[A-Z]+(?=[A-Z][a-z]|\d|_|$)|[A-Z]?[a-z]+|[A-Z]+|\d+/g)||[];
    const value=parts[w.toLowerCase()]||tokens.map(t=>parts[t.toLowerCase()]||t).join('');
    if(value&&value!==tokens.join(''))words[w]=value;
    return words[w]||w;
  }
  function split(s,lang){
    const list=s.match(python(lang)?hash:slash)||[],result=[];
    for(let i=0;i<list.length;i++){
      let w=list[i];
      if(list[i+1]==='.'&&Object.hasOwn(words,w+'.'+list[i+2])){
        w+='.'+list[i+2];
        i+=2;
      }
      result.push(w);
    }
    return result;
  }
  function index(files){
    for(const f of files){
      for(const m of f.members)methods.add(m.name);
      for(const m of f.text.matchAll(/[A-Za-z_]\w*/g))translate(m[0]);
    }
  }
  function kind(w){
    if(keyword.test(w))return 'kw';
    if(methods.has(w)||w.includes('.')||/^(Get|Set|Add|Create|Update|Find)/.test(w))return 'fn';
    return /^\w/.test(w)?'id':'op';
  }
  function describe(f,no){
    const s=f.lines[no-1].trim(),m=f.at.get(no);
    const zh=text=>split(text,f.lang).map(translate).join('').replace(/\s+/g,' ').trim();
    if(f.notes?.[no])return f.notes[no];
    if(!s)return ['',''];
    if(s==='{'||s==='}')return ['',s==='{'?'开始这段逻辑':'这段逻辑结束'];
    if(s.startsWith('//')||python(f.lang)&&s.startsWith('#'))return ['','注释 · '+s.replace(/^(?:\/\/|#)\s*/,'')];
    if(s.length>800)return ['','长行，请参照原文。'];
    if(m)return [m.name,'定义函数「'+translate(m.name)+'」。'];
    let r;
    if((r=s.match(/^(using|import)\s+([^;]+)/)))return [r[1],'引入 '+r[2]+' 中的功能。'];
    if((r=s.match(/^(?:\w+\s+)*(class|struct|enum|namespace|interface)\s+(\w+)/)))return [r[2],'定义'+translate(r[1])+'「'+translate(r[2])+'」。'];
    if((r=s.match(/^return(?:\s+(.+?))?;?$/)))return ['return',r[1]?'返回 '+zh(r[1])+'。':'结束当前函数。'];
    if((r=s.match(/^(if|elif|while)\s*(?:\((.+)\)\s*\{?|(.+):)$/)))return [r[1],translate(r[1])+' '+zh(r[2]||r[3])+'，执行下方代码。'];
    if((r=s.match(/^for\s+(\w+)\s+in\s+(.+):$/)))return ['for','依次取出 '+zh(r[2])+' 中的元素，记作 '+translate(r[1])+'。'];
    if(/^}?\s*else\s*[:{]?$/.test(s))return ['else','前面的条件不成立时，执行下方代码。'];
    if((r=s.match(/^([\w.[\]]+)\s*(\+=|-=|\*=|\/=)\s*(.+?);?$/)))return [r[1],zh(r[1])+({'+=':'增加 ','-=':'减少 ','*=':'乘以 ','/=':'除以 '})[r[2]]+zh(r[3])+'。'];
    if((r=s.match(/^([\w.[\]]+)(\+\+|--);?$/)))return [r[1],zh(r[1])+(r[2]==='++'?'增加 1。':'减少 1。')];
    if((r=s.match(/^(?:(?:const|var|let|int|float|double|string|bool)\s+)?([\w.[\]]+)\s*=(?!=|>)\s*(.+?);?$/)))return [r[1],'把 '+zh(r[2])+' 赋给 '+zh(r[1])+'。'];
    if((r=s.match(/^([\w.]+)\((.*)\);?$/)))return [r[1],'调用 '+zh(r[1])+(r[2]?'，传入 '+zh(r[2]):'')+'。'];
    const first=split(s,f.lang).find(w=>Object.hasOwn(words,w));
    return [first||'',zh(s)];
  }
  return {words,split,translate,describe,index,kind};
}
if(typeof module!=='undefined')module.exports=language;
