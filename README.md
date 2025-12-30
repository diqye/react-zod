# @diqye/react-zod
React开箱即用表单库，深度整合Zod Schema，调用`useZodForm`传入`Zod Schema`就能直接渲染表单`holder`，无需编写UI代码，自动实现Zod数据校验，兼容TailwindCSS样式且支持暗黑模式，表单数据联动一步到位


https://github.com/user-attachments/assets/71dbe4fd-3a4a-48e8-9a51-c4999b3657b8

> 视频中演示的源码在`src/demo`中

>  在线预览 [wwww.dogdog.work/react-zod](http://wwww.dogdog.work/react-zod)

## 核心特性
- 开箱即用：传入Zod Schema，无需手写任何UI代码
- 丰富的Schema类型支持：覆盖string/number/object等多类Zod基础类型
- 自动数据校验：依托Zod原生能力实现表单数据校验
- 样式适配：支持TailwindCSS、暗黑模式
- 数据联动：内置完善的表单数据联动逻辑
- 灵活扩展：支持自定义wrapper组件扩展表单渲染逻辑

## 安装
```bash
# 使用bun
bun add @diqye/react-zod

# 使用npm
npm install @diqye/react-zod
```

## 快速开始
### 基础使用
1. 在`tailwindcss`环境下的`global.css`中引入`@import "@diqye/react-zod/dist-npm/root.css";`
```css
@import "tailwindcss";
@import "@diqye/react-zod/dist.css";
...
```

2. 在组件中使用`useZodForm`
```tsx
import { useZodForm,z } from '@diqye/react-zod'
// 使用中文
z.config(z.locales.zhCN())

export function App() {
    // 传入Zod Schema，获取可直接渲染的holder、表单数据data、原始schema
  const { holder, data, schema } = useZodForm(
    z.object({
      name: z.string().meta({ title: "姓名" }),
      age: z.number().meta({ title: "年龄" }),
      isStudent: z.boolean().meta({ title: "是否学生" })
    })
  )

  return <>
    
      {/* 直接渲染holder即可生成完整表单 */}
      {holder}
      {/* 实时展示表单数据 */}
      表单数据：{JSON.stringify(data, null, 2)}
  </>
}
export default App
```

## 支持的Zod Schema类型
### 基础类型
- `string`：渲染字符串输入框
- `number`：渲染数字输入框
- `boolean`：渲染布尔值组件（是/否 按钮组）
- `null`：不渲染任何内容
- `undefined`：不渲染任何内容
- `literal`：渲染字面量，只有展示，不可修改
- `date`：渲染日期选择组件

### 复合类型
- `object`：渲染对象表单容器，自动解析子字段
- `tuple`：渲染元组表单容器，按顺序展示子项
- `array`：渲染列表表单容器，支持数组数据操作
- `union`：渲染联合类型选择组件（有特定规则限制）

### 特殊类型
- `nullable`：支持可空类型的表单渲染
- `optional`：支持可选类型的表单渲染
- `default`：支持带默认值的类型渲染

### Union类型特殊规则
Union类型仅支持以下两种场景：
1. 全部为literal类型（如`z.union([z.literal('male'), z.literal('female')])`）
2. 全部为包含literal类型cons字段的object（如`z.union([z.object({cos: z.literal('user'), name: z.string()}), z.object({cos: z.literal('admin'), role: z.string()})])`）

## 自定义扩展
### 自定义Wrapper组件
通过Zod Schema的meta配置自定义wrapper组件，扩展表单渲染逻辑：
```tsx
const schema = z.object({
  info: z.object({
    email: z.string().email().meta({ title: "邮箱" })
    .register(ui_rgt,{wrapper:Textarea}),
  })
});

function CustomForm() {
  const { holder } = useZodForm(schema);
  return holder;
}
```


### 暗黑模式
原生支持tailwindcss暗黑模式。

## 不支持的类型
若传入未支持的Zod类型，会渲染红色提示文本：`不支持的类型: [对应类型名]`
