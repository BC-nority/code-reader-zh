// Self-contained examples. Notes here apply only to this bundled source.
function demoSource(){
  const sample=(file,label,lines,notes)=>({
    ...customFile(file,lines.join('\n'),0),label,notes
  });
  const files=[
    sample('shipping.js','计算运费',[
      'function shippingFee(total, isMember) {',
      '  if (total >= 99) {',
      '    return 0;',
      '  }',
      '',
      '  const fee = 8;',
      '  if (isMember) {',
      '    return fee / 2;',
      '  }',
      '  return fee;',
      '}'
    ],{
      1:['shippingFee','根据订单总额和会员身份计算运费。'],
      2:['total >= 99','订单满 99 元时，进入免运费分支。'],
      3:['return 0','运费为 0 元，后面的代码不再执行。'],
      4:['','免运费判断结束'],
      6:['fee','未满 99 元，基础运费为 8 元。'],
      7:['isMember','检查顾客是否是会员。'],
      8:['fee / 2','会员运费减半，只需 4 元。'],
      9:['','会员判断结束'],
      10:['return fee','其他顾客支付 8 元运费。'],
      11:['','函数结束']
    }),
    sample('discount.py','计算折扣',[
      'def get_discount(price):',
      '    if price < 50:',
      '        return 0',
      '    return price // 10',
      '',
      'print(get_discount(85))'
    ],{
      1:['get_discount','根据价格计算能减免多少元。'],
      2:['price < 50','判断价格是否低于 50 元。'],
      3:['return 0','未达到门槛，不减免。'],
      4:['//','价格除以 10 后向下取整，得到减免金额。'],
      6:['print','输入 85 元，输出减免金额 8。']
    }),
    sample('Points.cs','累计积分',[
      'public class Points',
      '{',
      '    public int AddPoints(int score)',
      '    {',
      '        int bonus = 5;',
      '        return score + bonus;',
      '    }',
      '}'
    ],{
      1:['Points','定义一个处理积分的类。'],
      3:['AddPoints','传入当前分数，返回新的整数分数。'],
      5:['bonus','把奖励设为 5 分。'],
      6:['score + bonus','返回原分数加上 5 分的结果。']
    })
  ];
  return {id:'demo',name:'示例代码',demo:true,data:{files,rev:'demo',published:0}};
}
