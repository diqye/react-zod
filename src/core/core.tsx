import { useMemo, useState, type ComponentProps, type Dispatch, type FC, type HTMLProps, type JSX, type ReactElement, type ReactNode, type SetStateAction } from "react"
import z, { globalRegistry} from "zod"
import {Input} from "../../src/components/ui/input"
import {all, append, assoc, assocPath, filter, flatten, reject} from "ramda"


import { Select,SelectTrigger,SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ButtonGroup } from "@/components/ui/button-group"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

export {z}

export function label(title:string,description?:string) {
    return {title,description}
}
export type WrapperC<Extra={},S=any> = (props:{
    value: any,
    path: (string | number) [],
    setData: Dispatch<SetStateAction<any>>,
    showDefaultTitle?: boolean,
    schema: S 
} & Extra) => null | undefined | string | JSX.Element
export const ui_rgt = z.registry<{wrapper:WrapperC}>()

export function getMeta(schema:z.ZodType,defTitle?:string|boolean) : {
    title?: string | ReactNode,
    description?: string ,
    wrapper?: WrapperC
} {
    if(defTitle == false) defTitle = undefined
    const ui = ui_rgt.get(schema)
    const meta = globalRegistry.get(schema)
    return {
        title: meta?.title ?? defTitle,
        description: meta?.description,
        wrapper:ui?.wrapper
    }
}
export const createStringWrapper = <T extends "input" | "textarea" | "number">(
    type: T,
    options?: T extends "number" ? ComponentProps<"input"> 
    :  T extends "input" ? ComponentProps<"input">
    : ComponentProps<"textarea">
):WrapperC  => (props) => {
    
    const {title,description} = getMeta(props.schema,props.showDefaultTitle && props.path.join("."))
    
    const error_message = useMemo(()=>{
        const parsed = props.schema.safeParse(props.value)
        if(parsed.success == false) {
            return (parsed.error.issues[0]?.message ?? "")
        }
        return null
    },[props.value])
    let text = props.value
    if(props.value === 0) {
        text = "0"
    }
    const handleInput: HTMLProps<HTMLInputElement>["onInput"] =  e => {
        const text = e.currentTarget.value
        if(type == "number") {
            if(text == "") {
                props.setData(text)
                return
            }
            if(text.endsWith(".")) {
                props.setData(text)
                return
            }
            const number = Number(text)
            if(isNaN(number)) {
                props.setData(text)
                return
            }
            props.setData(number)
            return
        }
        props.setData(text)
    }
    const Input1 = type == "input" || type == "number" ? Input : Textarea as any
     const node = <>
        <Input1
            placeholder={description}
            value={text}
            style={{...error_message &&{
                "--input": "oklch(88.5% 0.062 18.334)",
                "--ring": "oklch(88.5% 0.062 18.334)"
            }}}
            onChange={handleInput}
            {...options}
        />
        <p className="text-sm h-5 text-red-500 dark:text-red-200">{error_message}</p>
    </>
    if(title == null) {
        return <div className="">
            {node}
        </div>
    }
    if(typeof title == "string") {
        return <div className="space-y-2">
            <h3 className="font-bold">{title}</h3>
            {node}
        </div>

    }
    return <div className="space-y-2">
        <div>{title as any}</div>
        {node}
    </div>
}

const String = createStringWrapper("input")
const NumberInput = createStringWrapper("number")

export const LiteralWrapper : WrapperC = (props) => {
    const {title} = getMeta(props.schema,props.showDefaultTitle && props.path.join("."))
    if(title == null) {
        return <div className="">
            <p>{props.value}</p>
        </div>
    }
    if(typeof title == "string") {
        return <div className="space-y-2">
            <div className="font-bold">{title}</div>
            <p>{props.value}</p>
        </div>
    }
    return <div className="space-y-2">
        <div>{title}</div>
        <p>{props.value}</p>
    </div>
}
export const createObjectWrapper = (layout:string[][]) : WrapperC => props => {
    const schema = props.schema as z.ZodObject<any>
    let list = [] as [string,ReactNode][]
    for(const key in schema.def.shape) {
        const zf = useZodForm(
            schema.def.shape[key],
            props.value[key],
            {
                path: [...props.path,key],
                setData: f => {
                    if(typeof f == "function") {
                        props.setData(assocPath([key],f(props.value[key])))
                        return
                    }
                    props.setData(assocPath([key],f))
                },
                showDefaultTitle: props.showDefaultTitle
            }
        )
        list.push([key,<div key={key}>{zf.holder}</div>])
    }
    return <div className="space-y-8">
        {layout.map((item,key)=>{
            return <div key={key} className="gap-8 justify-start items-start" style={{
                display: "grid",
                gridTemplateColumns: `repeat(${item.length}, minmax(0, 1fr))`
            }}>
                {item.map(l=>{
                    if(l == "") return null
                    let origin_item = list.find(a=>a[0] == l)
                    if(origin_item == null) return null
                    origin_item[0] = ""
                    return origin_item[1]
                })}
            </div>
        })}
        {list.filter(a=>a[0]!="").map(a=>a[1])}
    </div>
}

const ObjectWrapper = createObjectWrapper([])
export const createTupleWrapper = (layout:number[][]): WrapperC => props => {
    const schema = props.schema as z.ZodTuple<[any]>
    let list = []
    for(const [index,item] of schema.def.items.entries()) {
        const zf = useZodForm(
            item,
            props.value[index],
            {
                path: [...props.path,index],
                setData: f => {
                    if(typeof f == "function") {
                        props.setData(assocPath([index],f(props.value[index])))
                        return
                    }
                    props.setData(assocPath([index],f))
                },
                showDefaultTitle: props.showDefaultTitle
            }
        )
        list.push([index,<div key={index}>{zf.holder}</div>])
    }
    return <div className="space-y-8">
        {layout.map((item,key)=>{
            return <div key={key} className="gap-8 justify-start items-start" style={{
                display: "grid",
                gridTemplateColumns: `repeat(${item.length}, minmax(0, 1fr))`
            }}>
                {item.map(l=>{
                    if(l == -1) return null
                    let origin_item = list.find(a=>a[0] == l)
                    if(origin_item == null) return null
                    origin_item[0] = -1
                    return origin_item[1]
                })}
            </div>
        })}
        {list.filter(a=>a[0]!= -1).map(a=>a[1])}
    </div>
}
const TupleWrapper = createTupleWrapper([])

export const HiddenWrapper : WrapperC = props => {
    return null
}
export const UnionWrapper : WrapperC = props => {
    const {title,description} = getMeta(props.schema,props.showDefaultTitle && props.path.join("."))
    const schema = props.schema as z.ZodUnion<[z.ZodType]>

    const node = useMemo(()=>{
        const literal_list = schema.def.options
        if(all(x=>x.def.type == "literal",literal_list)){
            return <div className="space-y-2">
                {title && <p className="font-bold">{title}</p>}
                <Select value={props.value} onValueChange={e=>{
                    props.setData(e)
                }}>
                    <SelectTrigger
                        className="w-full"
                    >
                        <SelectValue placeholder={description ?? title} />
                    </SelectTrigger>
                    <SelectContent>
                        {literal_list.map((item:any,key)=>{
                            const {title} = getMeta(item,item.def.values[0])
                            return <SelectItem
                                value={item.def.values[0]}
                                key={key}
                            >{title}</SelectItem>
                        })}
                    </SelectContent>
                </Select>
            </div>
        }
        if(all(x=>{
            if(isObjectType(x) == false) return false
            if(x.def.shape.cos.def.type != "literal") return false
            return true
        },literal_list)){
            const schema = literal_list.find((a:any)=>{
                return a.shape.cos.def.values[0] == props.value.cos
            })
            return <div className="space-y-2">
                {title && <p className="font-bold">{title}</p>}
                <Select value={props.value.cos} onValueChange={e=>{
                    props.setData({...defValue(literal_list.find(a=>{
                        if(isObjectType(a) == false) return false
                        return a.shape.cos.def.values[0] == e
                    }) ?? z.any()),cos:e})
                }}>
                    <SelectTrigger
                        className="w-full"
                    >
                        <SelectValue placeholder={description ?? title} />
                    </SelectTrigger>
                    <SelectContent>
                        {literal_list.map((item:any,key)=>{
                            const value = item.shape.cos.def.values[0]
                            const {title} = getMeta(item.shape.cos,value)
                            return <SelectItem
                                value={value}
                                key={key}
                            >{title}</SelectItem>
                        })}
                    </SelectContent>
                </Select>
                <div>
                    <ObjectWrapper
                        path={props.path}
                        setData={props.setData}
                        showDefaultTitle={props.showDefaultTitle}
                        schema={schema ?? z.object({})}
                        value={props.value}
                     />
                </div>
            </div>
        }
        return <p className="text-red-500">{props.path.join(".")}: union类型只支持全是字面量或带cos属性类型为字面量的对象</p>
    },[props.value])
    return node
}

export const BooleanWrapper : WrapperC = props => {
    const {title} = getMeta(props.schema,props.showDefaultTitle && props.path.join("."))

    const node = <ButtonGroup>
        <Button
            onClick={()=>props.setData(true)}
            className="cursor-pointer"
            variant={props.value ? "outline" : "secondary"}>是</Button>
        <Button
            onClick={()=>props.setData(false)}
            className="cursor-pointer"
            variant={props.value == false ? "outline" : "secondary"}>否</Button>
    </ButtonGroup>
    if(title == null) {
        return <div className="">
            {node}        
        </div>
    }
    if(typeof title == "string") {
        return <div className="space-y-2">
            <div className="font-bold">{title}</div>
            {node}
        </div>
    }
    return <div className="space-y-2">
        <div>{title}</div>
        {node}
    </div>
}

export const DefaultWrapper : WrapperC<{default:any}> = props => {
    const schema = props.schema
    if(isDefaultType(schema) == false) return null
    const value = props.value ?? props.default
    const zf = useZodForm(
        schema.def.innerType as any,
        value,
        {
            path: props.path,
            setData: f => {
                if (typeof f == "function") {
                    props.setData(f(value))
                    return
                }
                props.setData(f)
            },
            showDefaultTitle: props.showDefaultTitle
        }
    )
    return zf.holder
}
export const createNullableOrOptionalWrapper = (defaultValue:null|undefined) : WrapperC<{},z.ZodNullable | z.ZodOptional> => props => {
    const schema = props.schema
    const {title} = getMeta(schema,props.showDefaultTitle && props.path.join("."))

    const value = props.value === defaultValue ? defValue(schema.def.innerType as any) : props.value
    const zf = useZodForm(
        schema.def.innerType as any,
        value,
        {
            path: props.path,
            setData: f => {
                if (typeof f == "function") {
                    props.setData(f(value))
                    return
                }
                props.setData(f)
            },
            showDefaultTitle: props.showDefaultTitle
        }
    )
    return <div className="space-y-2">
        <div className="flex items-center space-x-2">
            <Label>
                <Switch
                    checked={props.value === defaultValue}
                    onCheckedChange={e=>{
                        if(e == false) {
                            props.setData(defValue(schema.def.innerType as any))
                            return
                        }
                        props.setData(defaultValue)
                    }}
                />
                <span>{title ?? `设为${defaultValue + ""}`}</span>
            </Label>
        </div>
        {props.value !== defaultValue && zf.holder}
    </div>
}

const NullableWrapper = createNullableOrOptionalWrapper(null)
const OptinalWrapper = createNullableOrOptionalWrapper(undefined)
export const ListItemWrapper : WrapperC<{
    onRemove: () => void,
    onPrev: () => void,
    onNext: () => void
}> = props => {
    const schema = props.schema
    const {title,description} = getMeta(schema,props.showDefaultTitle && props.path.join("."))

    const value = props.value
    const zf = useZodForm(
        schema,
        value,
        {
            path: props.path,
            setData: f => {
                if (typeof f == "function") {
                    props.setData(f(value))
                    return
                }
                props.setData(f)
            },
            showDefaultTitle: props.showDefaultTitle
        }
    )
    return <Card className="py-4 gap-4">
        <CardHeader className="px-4">
            <CardTitle>{title}</CardTitle>
            <CardDescription>
                {description}
            </CardDescription>
            <CardAction>
                <Button variant="link" onClick={props.onRemove}>删除</Button>
            </CardAction>
        </CardHeader>
        <CardContent className="px-4">
            {zf.holder}
        </CardContent>
        <CardFooter className="space-x-8 px-4">
            <Button variant={"outline"} onClick={props.onPrev}>上移</Button>
            <Button variant={"outline"} onClick={props.onNext}>下移</Button>
        </CardFooter>
    </Card>
}
export const createListWrapper = (cols:number) :WrapperC<{},z.ZodArray> => props => {
    const schema = props.schema
    const {title} = getMeta(schema,props.showDefaultTitle && props.path.join("."))
    
    return <div className="space-y-2">
        {title && <h2 className="font-bold">{title}</h2>}
        <div className="grid gap-8" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {props.value.map((a: any, key: number) => {
                return <ListItemWrapper
                    key={key}
                    schema={schema.def.element}
                    path={[...props.path, key]}
                    setData={f => {
                        if (typeof f == "function") {
                            props.setData(assocPath([key], f))
                            return
                        }
                        props.setData(assoc(key,f))
                    }}
                    showDefaultTitle={props.showDefaultTitle}
                    value={props.value[key]}
                    onRemove={()=>{
                        props.setData((xs:any)=>xs.filter((_:any,i:number)=>i != key))
                    }}
                    onNext={()=>props.setData((xs:any[])=>{
                        const prev_list = xs.slice(0,key)
                        const rest_list = xs.slice(key)
                        if(rest_list.length <= 1) {
                            return [...rest_list,...prev_list]
                        }
                        const [current,current_next,...next_list] = rest_list
                        return [...prev_list,current_next,current,...next_list]
                    })}
                    onPrev={()=>props.setData((xs:any[])=>{
                        let list = [...xs]
                        if(key == 0) {
                            return [...list.slice(1),list[0]]
                        }
                        const [prev,curr] = [list[key-1],list[key]]
                        list[key-1] = curr
                        list[key] = prev
                        return list
                    })}
                />
            })}
            <div className="grid items-center justify-center">
                <Button onClick={()=>{
                    props.setData(append(defValue(schema.def.element as any)))
                }}>添加</Button>
            </div>
        </div>
    </div>
}
const ListWrapper = createListWrapper(2)

export const DateWrapper : WrapperC = props => {
    const {title} = getMeta(props.schema)
    const dateStr = useMemo(()=>{
        const pad0 = (n:number) => n < 10 ? "0" + n : n
        const d = props.value as Date
        const year = d.getFullYear()
        const m = pad0(d.getMonth() + 1)
        const date = pad0(d.getDate())
        return year + "-" + m + "-" + date
    },[props.value])
    if(title == null) {
        return <div>
            <input
                type="date"
                value={dateStr}
                onChange={e=>props.setData(new Date(e.currentTarget.value))}
            />
        </div>
    }
    return <div className="space-y-2">
            <div className="font-bold">{title}</div>
            <input
                value={dateStr}
                type="date"
                onChange={e=>props.setData(new Date(e.currentTarget.value))}
            />
        </div>
}
export function useZodForm<T extends z.ZodType>(
    schema:T,
    data?:z.output<T>,
    options?:{
        path?: (string | number) [],
        showDefaultTitle?:boolean,
        setData?:Dispatch<SetStateAction<z.core.output<T>>>
    } ) {
    if(data == null && isNullableType(schema) == false && isOptionalType(schema) == false) {
        data = defValue(schema) as any
    }
    const [data_inner,setData] = options?.setData == null ? useState<typeof data>(data)
    : [data,options.setData]


    function holderFn (data:z.output<T>,schema: T) {
        const def = schema.def
        const {wrapper} = getMeta(schema)
        if(wrapper != null) {
            const A = wrapper as FC<any>
            return <A
                schema={schema}
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                value={data}
            />
        }
        if(def.type == "string") {
            return <String
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        } 
        if(def.type == "number") {
            return <NumberInput
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        } 
        if(def.type == "null") return null
        if(def.type == "undefined") return undefined
        if(def.type == "object") {
            return <ObjectWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }

        if(def.type == "tuple") {
            return <TupleWrapper 
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        if(def.type == "literal") {
            return <LiteralWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        
        if(def.type == "union") {
            return <UnionWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        if(def.type == "boolean") {
            return <BooleanWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        
        if(isDefaultType(schema)) {
            return <DefaultWrapper
                default={schema.def.defaultValue}
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        if(isNullableType(schema)) {
            return <NullableWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        if(isOptionalType(schema)) {
            return <OptinalWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        if(isArrayType(schema)) {
            return <ListWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        if(isDateType(schema)) {
            return <DateWrapper
                path={options?.path ?? []}
                setData={setData}
                showDefaultTitle={options?.showDefaultTitle}
                schema={schema}
                value={data}
            />
        }
        return <div className="">
            <p className="text-red-500">不支持的类型: {def.type}</p>
        </div>
    }
    return {
        holder:holderFn(data_inner as any,schema),
        setData,
        data:data_inner,
        schema
    }
}

export function isNullableType(schema:z.ZodType): schema is z.ZodNullable {
    return schema.def.type === "nullable"
}
export function isOptionalType(schema:z.ZodType): schema is z.ZodOptional {
    return schema.def.type === "optional"
}
export function isObjectType(schema:z.ZodType): schema is z.ZodObject {
    return schema.def.type === "object"
}
export function isTupleType(schema:z.ZodType): schema is z.ZodTuple {
    return schema.def.type === "tuple"
}
export function isLiteralType(schema:z.ZodType): schema is z.ZodLiteral {
    return schema.def.type === "literal"
}
export function isArrayType(schema:z.ZodType): schema is z.ZodArray {
    return schema.def.type === "array"
}
export function isUnionType(schema:z.ZodType): schema is z.ZodUnion {
    return schema.def.type === "union"
}
export function isDefaultType(schema:z.ZodType): schema is z.ZodDefault {
    return schema.def.type === "default"
}
export function isDateType(schema:z.ZodType): schema is z.ZodDate {
    return schema.def.type === "date"
}
export function defValue<T extends z.ZodType>(schema:T):z.input<T> {
    const def = schema.def
    if(def.type == "number") {
        return 0 as any
    }
    if(def.type == "string") {
        return "" as any
    }
    if(isObjectType(schema)) {
        let obj = {}
        for(const [key,item] of Object.entries(schema.shape)) {
            // @ts-ignore
            obj[key] = defValue(item)
        }
        return obj as any
    }
    if(isTupleType(schema)) {
        return schema.def.items.map(a=>defValue(a as any)) as any
    }
    if(isLiteralType(schema)) {
        return schema.def.values[0] as any
    }
    if(isArrayType(schema)) {
        return [] as any
    }
    if(isUnionType(schema)) {
        return defValue(schema.def.options[0] as any) as any
    }
    if(def.type == "bigint") {
        return 0 as any
    }
    if(def.type == "boolean") {
        return false as any
    }
    if(def.type == "int") {
        return 0 as any
    }
    if(def.type == "nan") {
        return NaN as any
    }
    if(def.type == "optional") {
        return undefined as any
    }
    if(def.type == "null") {
        return null as any
    }
    if(def.type == "undefined") {
        return undefined as any
    }
    if(def.type == "nullable") {
        return null as any
    }
    if(def.type == "void") {
        return void 0 as any
    }
    if(def.type == "any") {
        return null as any
    }
    if(isDefaultType(schema)) {
        return schema.def.defaultValue as any
    }
    if(isDateType(schema)) {
        return new Date() as any
    }
    throw "Unsupport"
}