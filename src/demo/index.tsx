
import { z,createObjectWrapper, createStringWrapper, createTupleWrapper, defValue, useZodForm, ui_rgt, type WrapperC, label, HiddenWrapper } from "@/core/core"
import { useEffect, useMemo, type FC } from "react"
z.config(z.locales.zhCN())

const Textarea = createStringWrapper("textarea",{className:"h-40"})
const LayoutObject = createObjectWrapper([["dark"],["userName","age","gender"],["married","area",""]])
const LayoutTuple = createTupleWrapper([[0,1,2]])
export function App() {
    const {holder,data,schema} = useZodForm(
        z.object({
            dark: z.undefined().nullable().meta(label("高亮/暗黑")),
            userName: z.string().min(2).max(5)
            .meta({title:"用户名"}).default("张三"),
            age: z.number().min(0).max(150).meta({title:"年龄"}),
            gender: z.union([
                z.literal("male").meta(label("男")),
                z.literal("female").meta(label("女")),
                z.literal("confidential").meta({title:"保密"}),
            ]).meta({title:"性别"}),
            note: z.string().max(1000)
            .nonempty()
            .meta({title:"备注",description:"用户的基本信息"})
            .register(ui_rgt,{wrapper:Textarea}),
            area: z.literal("北京").meta({title:"地区"}).nullable().meta(label("不需要地区")),
            wanted: z.literal("想要学习英语"),
            married: z.boolean().meta({title:"是否已婚"}),
            tuple: z.tuple([
                z.string().describe("string"),
                z.string().describe("b"),
                z.string().describe("c")
            ]).register(ui_rgt,{wrapper:LayoutTuple}),
            date: z.date().meta(label("日期")),
            identity: z.union([
                z.object({
                    cos: z.literal("phone").meta(label("手机号")).register(ui_rgt,{wrapper:HiddenWrapper}),
                    phone: z.string().meta(label("手机号"))
                }),
                z.object({
                    cos: z.literal("identity").meta(label("身份证")).register(ui_rgt,{wrapper:HiddenWrapper}),
                    identity: z.string().meta(label("身份证"))
                })
            ]).meta(label("身份类型")),
            list: z.string().meta({title:"你的过往",description:"description"}).array().meta({title:"过往"}),
        }).register(ui_rgt,{wrapper:LayoutObject}),
        
    )
    const text = useMemo(()=>{
        const parsed = schema.safeParse(data)
        if(parsed.success) {
            return JSON.stringify(data,undefined,4)
        }
        const pretty_error = z.prettifyError(parsed.error)
        const origin = JSON.stringify(data,undefined,4)
        return pretty_error + "\n" + origin
    },[data])
    useEffect(()=>{
        if(data?.dark === undefined) {
            document.body.classList.add("dark")
        } else {
            document.body.classList.remove("dark")
        }
    },[data?.dark])
    return <div className="p-8 grid grid-cols-2 gap-8 bg-background text-foreground">
        {holder}
        <textarea className="bg-foreground/80 text-background/90 p-4 rounded-xl"
            value={text}
            readOnly
        />
    </div>
}