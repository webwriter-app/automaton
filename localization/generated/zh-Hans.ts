
    // Do not modify this file by hand!
    // Re-generate this file by running lit-localize

    import {html} from 'lit';
    import {str} from '@lit/localize';

    /* eslint-disable no-irregular-whitespace */
    /* eslint-disable @typescript-eslint/no-explicit-any */

    export const templates = {
      'h25e62c96f8182fcc': html`
          <span>自动机
          <sl-badge variant="success">接受
          </sl-badge> 字词
          <b>${0}</b>.
          </span>
        `,
'h28031e78bb7297a9': html`
          <span>自动机
          <sl-badge variant="danger">拒绝
          </sl-badge> 这个词
          <b>${0}</b>.
          </span>
        `,
'h2e7f32ac617924d0': html`缺失的过渡
          <b>${0}</b>
        `,
'h5130af20b6d54f05': html`多重过渡
          <b>${0}</b>
        `,
'h56d667fd1fb9d47d': html`请修复以下
          <sl-badge variant="danger">错误
          </sl-badge> 以运行模拟：
        `,
'h6c2fe3d409d7ba36': html`未找到有效路径。自动机
          <sl-badge variant="danger">拒绝
          </sl-badge> 字词
          <b>${0}</b>.
        `,
's02232ef4da5e61a7': `双击/长按添加节点`,
's05c44a5db696fcaf': `编辑`,
's061cc20e3432dead': `暂停`,
's0818a49b5c45420d': `切换到 NFA`,
's09243007b5b91006': `如果`,
's09353907b5c79284': `终点`,
's099877714a72ad3a': `从底部连接`,
's0fbf6dc6a1966408': `下一页`,
's11d9bfbb22894ce3': `更改为另一种自动机类型会删除 PDA 堆栈操作。继续？`,
's1b00cf75d5f4f616': `选择移动：`,
's1f8d4c03eed89a7b': str`将 ${0} 压入栈顶`,
's21a771798c563b26': `只有确定有限自动机（DFA）才能用吸收状态补全。`,
's24db1bf1e8c00803': `切换到编辑模式以完成 DFA。`,
's255857544a9d5ec0': `重置`,
's261af1b4598fef3f': `允许的模式`,
's27689c7297057a5a': `字母表`,
's2ea31ea953b32ee5': `带空符号的过渡`,
's2f64461723d3df5d': `改变`,
's3050764b15c8baf0': `显示过渡表`,
's335050fdf97d8f6e': `未定义初始状态`,
's337a1e9022a8d19f': `表格`,
's352719d86112de9a': `帮助`,
's35f1dd3fd023476a': `自动化`,
's36494e700fe1e5c6': `循序渐进`,
's36dfd719c2d7c63c': `NFA`,
's3a2084e9089a7fca': `自动机还没有状态`,
's3c0d17bad169557b': `无`,
's3de7bee91528e5cc': `堆栈操作`,
's3e141c08e0ace321': `测试语言`,
's42b6431842b835b3': `语言`,
's42cbd8dca939a9c7': `检查`,
's4b10acae683d2978': `全屏`,
's4f6476c3d1856c19': `无法继续前进。换一条路`,
's521208df9ea3e694': `单击或拖动 + 添加节点`,
's52a408dd8b7508c0': `从左侧连接`,
's5590dbf7e425789d': `标签`,
's5787e20cab57b383': `未知错误`,
's5798e7f4322a6963': `过渡`,
's59329d2125467032': `自动机定义`,
's5e8250fb85d64c23': `关闭`,
's5ec50a9b8d60c15f': `切换到 DFA`,
's61f0ff0bab2b8310': `动画`,
's638f1298728a57d5': `从右侧连接`,
's64ef2a6c2dd1d3d1': `编辑`,
's6503256c2de2745c': `边缘`,
's666ab5f59c125645': `删除过渡`,
's66bd1cc6d2f6b68d': `节点`,
's66da3efd9a45b25a': `空检查`,
's66fd00b9507b3fee': `需要一个空栈`,
's699faf39e76b0a5c': `启用吸收状态`,
's6bcb0cb70a6c9552': `已关闭用吸收状态补全的功能。`,
's6c80030e2762459d': `压栈`,
's6d8c02aee480af7a': `菜单`,
's712930d1235f18b5': `JFLAP 文件不完整，或使用了自动机无法表示的功能。`,
's71813a5a8d63ac81': `输入字`,
's740d542bbe696de5': `读取`,
's74a96f52fd23c3e8': `定义多个初始状态`,
's779b5819564f2f50': `出栈`,
's7815e752b14f6f96': `添加吸收状态`,
's7b72a2e6d7ff3291': `通过拖放移动元素`,
's7df224ba56fb8e1e': `模式开关`,
's7f59f507e02a2f38': `查看`,
's860b83fc8a41ca5c': `自动机类型`,
's8a0ee3d87938f19a': `节点`,
's8a7f6fa052132a14': `警告`,
's8d5ca919f3cad950': `PDA`,
's8da37819f40688b0': `出栈`,
's8e3f9c3e183abbda': `预定义字母`,
's8f1034e1a9d93097': `决赛`,
's9027f3efff46b1d1': `保持堆栈不变`,
's904fefb3d01cb2ae': `空的`,
's9274cd474969c49c': `切换模式（Ctrl+M）`,
's93ef8405b9b83023': `状态图`,
's94ede397ea7482ef': `终态`,
's95188a7aedfcf343': `不允许更改转换。`,
's956c5a9fb7ee0b23': `手册`,
's970d041a28d1067d': `压栈`,
's9743ae66a33c61aa': `尝试了过多配置仍未得到结果，运行已停止。请检查是否有 ε 循环不断将符号压入栈中。`,
's9952d0dbf104795a': `初始状态`,
's9f4a96e81b296478': `通过拖放添加过渡效果`,
'sa0a141a796a5b36a': `弯曲`,
'sa4088b649da557a5': `自动检查`,
'sa509e89708954725': `在完成 DFA 之前添加状态。`,
'sa6ab5184d6315895': `起点`,
'sa82cf626cfa888ac': `模拟控制器`,
'saad05eab0e59411c': `输入单词，例如 aaabbb，step;step;stop`,
'sad743c81472a217f': `状态`,
'sae239213b7c70376': `状态`,
'sae4f7c13b7ec18ff': `堆栈`,
'sb158679e0851297f': `删除符号`,
'sb3fa6348186c2022': `栈字母表`,
'sb508f35111b54817': `显示帮助`,
'sb80ac0a010cbc647': `自动机类型`,
'sb96a5d63b20eb653': `只能导入 JFLAP 有限自动机和下推自动机。`,
'sba6693303903d6b8': `添加符号`,
'sc0bffa27613488fe': `选择一个节点或过渡进行编辑`,
'sc1611c0558728a2a': `职位`,
'sc16e00a7a8b2fde2': `返回`,
'sc5a051b7aba488de': `用 × 删除堆栈项目`,
'sc6fa8596f1438baa': str`从栈顶弹出 ${0}`,
'sc725a41694d85bb0': `测试用例`,
'sc855ea9bc9a1cc6d': `切换到掌上电脑`,
'scbb4cdb4d52edc80': `测试用语`,
'scd105819b5a10243': `播放`,
'scfcffcf35292bc6f': `模拟`,
'sd07c6d5726032834': `还没有过渡`,
'sd083d3aa96af5af1': `符号`,
'sd2223afb7d6b100d': `类型`,
'sd60a7dde73859828': `保持`,
'sd9ad53251f2330a5': `停止`,
'sd9bdfc0f95188eea': `删除节点`,
'sdb05063db77404d8': `自动机数据块无效或使用不受支持的格式。`,
'sdc673e73b5c13aea': `删除`,
'sdf60145f119b14de': str`栈顶为 ${0}`,
'se033711991bc46ea': `DFA`,
'se06ad3e4a4e4639d': `此组件不支持这种自动机类型。`,
'se432909b8e9691c8': `用吸收状态补全 DFA`,
'se4c06056144c9044': `这不是 JFLAP 文件。`,
'se5113f4874d8494d': `初始栈`,
'se63c78875f5b2178': `添加节点`,
'se8dca0132c66ae03': `权限`,
'sea4f20ea1ece70a0': `定义`,
'sebb13b4e50b16dcc': `从顶部连接`,
'sed72ab193dd16a0a': `模拟暂停。`,
'see1583c51558a666': `不允许添加状态或转换。`,
'sf01fbe6cf8d14047': `在完成 DFA 之前定义一个字母表。`,
'sf62fea3229bf87c8': `显示正式定义`,
'sf74f8907aaf4051a': `转换表`,
'sf9aee319a006c9b4': `添加`,
'sfac37d2aebc30dcd': `切换到编辑模式以更改自动机类型。`,
'sfb68cae41d749423': `初始`,
'sfc513553a0d4ed1c': `删除堆栈项`,
'sfe31787cc1b7e04e': `DFA 已经为每个状态的每个符号提供了一个转换。`,
    };
