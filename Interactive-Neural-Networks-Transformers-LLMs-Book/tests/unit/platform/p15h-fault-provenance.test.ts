// SOURCE ONLY: independent review counterexamples and genuine positives, all UNRUN.
import {expect,it} from 'vitest';
import {ROOT,launchAsync} from '../p13/a_support';
const fixture=String.raw`
import builtins, importlib.util, json, sys
from contextlib import redirect_stdout
from copy import deepcopy
from functools import partial
from io import StringIO
from pathlib import Path
from types import CodeType
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve()
def need(value,message='fault provenance regression'):
    if not value: raise AssertionError(message)
def load(name,relative):
    spec=importlib.util.spec_from_file_location(name,root/relative)
    module=importlib.util.module_from_spec(spec);sys.modules[name]=module
    spec.loader.exec_module(module);return module
c=load('_iv66_fault_canonical','code/python/p15/iv66.py')
d=load('_iv66_fault_entry','oracle/p15/iv66_exact.py');a=d._a
state,record=dict(helper='DEFAULT_IV66'),dict(c.DEFAULT_IV66)
need(d.verify_record(state,record)['status']=='verified-helper')
modules=a._support();generic=modules['book_iv_oracle_p13_generalization_authority']
decoder=modules['book_iv_oracle_p15_decoder_authority'];pack=generic.struct.pack
def cli_packet(state,record,status,code=None):
    output=StringIO()
    with redirect_stdout(output): result=d.cli(['--verify',json.dumps(dict(state=state,record=record),allow_nan=False)])
    report=json.loads(output.getvalue())
    need(result==(1 if status=='verification-failed' else 0) and report['status']==status)
    if code is not None: need(report['code']==code)
def numerical():
    trace=c.capstone_trace();result=c.evaluate_capstone(dict(c.DEFAULT_IV66),trace,'Actual')
    helper=dict(helper='evaluateCapstone',value=dict(c.DEFAULT_IV66),prefix='Actual')
    packet=json.loads(json.dumps(dict(result=result,trace=dict(outputs=trace.outputs,steps=trace.steps)),allow_nan=False))
    need(d.verify_record(helper,packet)['status']=='verified-helper');return helper,packet
`;
const counters={
ownedData:String.raw`
raised=[]
def capture(frame,event,arg):
    if event=='exception' and frame.f_code is a.require.__code__: raised.append(arg[1])
    return capture
class Meta(type): __eq__=partial(a.require,False)
class Operand(metaclass=Meta): pass
def mutate(changed): changed['q1']=Operand()
sys.settrace(capture)
try:
    if __debug__:
        try: a.check_public_mutation(state,record,mutate)
        except BaseException as error:
            need(len(raised)==1 and error is raised[0] and a._invocation_rejection(error) is False,'Real hook swallowed/replaced C/metaclass reentry.')
        else: raise AssertionError('Owned DATA edge authorized require.')
    else:
        touched=[]
        try: a.check_public_mutation(state,record,lambda changed:touched.append(changed))
        except RuntimeError as error: need(str(error)=='IV66 explicit checks require assertions; remove -O.' and not touched)
        else: raise AssertionError('Explicit hook must refuse -O.')
        changed=dict(record);mutate(changed)
        try: d.verify_record(state,changed)
        except BaseException as error: need(len(raised)==1 and error is raised[0] and a._invocation_rejection(error) is False)
        else: raise AssertionError('Optimized verification swallowed DATA reentry.')
finally: sys.settrace(None)
`,
stageFactory:String.raw`
formatted=[];secondary=RuntimeError('secondary reason formatter')
class Reason:
    def __str__(self): formatted.append(True);raise secondary
def inject(marker,state):
    class Meta(type):
        def __eq__(cls,other): raise marker
    class Operand(metaclass=Meta): pass
    if state['helper']=='capstoneState': state['value']['q1']=Operand()
    else: state['calls'][0]['inputs']['x']=Operand()
    try: d.verify_record(state,{})
    except BaseException as error: need(error is marker and a._invocation_rejection(error) is False,'Converter formatted an unproved fault.')
    else: raise AssertionError('Converter swallowed an unproved fault.')
inject(a.StageFault('NONFINITE','finite',Reason()),dict(helper='capstoneState',value=dict(c.DEFAULT_IV66)))
try: a._collector_call(decoder.PublicTrace(),dict(id='',label='l',equation='e',explanation='x',inputs={},outputs={}))
except a.FactoryFault as error: prior=error
else: raise AssertionError('Capture real prior collector fault.')
prior.args=(Reason(),)
call=dict(id='proof',label='l',equation='e',explanation='x',inputs={},outputs={})
inject(prior,dict(helper='capstoneTrace',calls=[call]));need(formatted==[])
`,
readonlyFields:String.raw`
helper,packet=numerical();packet=deepcopy(packet);packet['result']['natives'][0]['output']=-1.0
fault=generic.Fault;names=('__getattribute__','__str__');before={name:vars(fault).get(name) for name in names}
accesses=[];triggered=[];secondary=RuntimeError('secondary readonly dispatch')
def hostile(self,name):
    if name in ('code','__traceback__'): accesses.append(name);raise secondary
    return BaseException.__getattribute__(self,name)
def hostile_str(self): accesses.append('str');raise secondary
def restored_pack(*args,**kwargs):
    frame=sys._getframe().f_back
    while frame is not None and frame.f_code is not a.PublicGraph.native.__code__: frame=frame.f_back
    if frame is not None:
        generic.struct.pack=pack;fault.__getattribute__,fault.__str__=hostile,hostile_str;triggered.append(True)
    return pack(*args,**kwargs)
generic.struct.pack=restored_pack
try:
    cli_packet(helper,packet,'verification-failed','NATIVE_OUTPUT');need(triggered==[True] and accesses==[])
finally:
    generic.struct.pack=pack
    for name,value in before.items():
        if value is None: delattr(fault,name)
        else: setattr(fault,name,value)
`,
compilerProduct:String.raw`
native=builtins.compile;path=Path(generic.__file__);source=path.read_bytes()
altered_source=source.replace(b'if not condition:',b"if not condition or reason == 'foreign selected native':",1);need(altered_source!=source)
donor=native(altered_source,str(path),'exec',dont_inherit=True)
donor_require=next(code for code in donor.co_consts if type(code) is CodeType and code.co_name=='require')
original_code=generic.require.__code__;certificates=tuple(a._CERTIFICATES);calls=[];switched=[];emitted=[]
def wrapper(*args,**kwargs):
    calls.append((args[1],kwargs));need(len(args)==3 and kwargs=={'dont_inherit':True})
    return donor if args[1]==str(path) else native(*args,**kwargs)
def switch(*args,**kwargs):
    generic.struct.pack=pack;generic.require.__code__=donor_require
    for index,certificate in enumerate(a._CERTIFICATES):
        if certificate[0] is generic:
            declarations=tuple(item[:2]+(donor_require,)+item[3:] if item[0]=='require' else item for item in certificate[3])
            a._CERTIFICATES[index]=certificate[:3]+(declarations,)+certificate[4:]
    builtins.compile=wrapper;switched.append(True);return pack(*args,**kwargs)
def capture(frame,event,arg):
    if event=='exception' and frame.f_code is a._declarations.__code__ and type(arg[1]) is ImportError: emitted.append(arg[1])
    return capture
generic.struct.pack=switch;sys.settrace(capture);output=StringIO()
try:
    try:
        with redirect_stdout(output): d.cli(['--verify',json.dumps(dict(state=state,record=record))])
    except BaseException as error:
        need(type(error) is ImportError and str(error)=='IV66 unproved fallback compiler product.')
        need(emitted and error is emitted[0],'Outer CLI lost actual guard exception SAME.')
    else: raise AssertionError('Compiler/code/CERT forgery minted proof.')
    need(switched==[True] and any(filename==str(path) for filename,_ in calls) and output.getvalue()=='')
finally:
    sys.settrace(None);builtins.compile=native;generic.struct.pack=pack
    generic.require.__code__=original_code;a._CERTIFICATES[:]=certificates
`,
auditedCodeCapture:String.raw`
helper,packet=numerical()
target=generic.require;genuine=target.__code__;certificates=tuple(a._CERTIFICATES)
source=Path(generic.__file__).read_bytes()
altered=source.replace(b'if not condition:',b"if not condition or reason == 'Native occurrence identity differs.':",1)
need(altered!=source)
donor_module=builtins.compile(altered,generic.__file__,'exec',dont_inherit=True)
donor=next(code for code in donor_module.co_consts if type(code) is CodeType and code.co_name=='require')
declarations_code=a._declarations.__code__;identity_code=a._identity.__code__
comparison_line=next(index for index,line in enumerate(Path(a.__file__).read_text().splitlines(),1)
                     if 'function.__globals__ is not vars(module)' in line and 'expected' in line)
armed=False;switched=[];compared=[];reread=[];raised=[];admitted=[];dispatched=[]
def audit(event,args):
    if not armed or event!='object.__getattr__' or args[0] is not target or args[1]!='__code__': return
    frame=sys._getframe().f_back
    if frame.f_code is declarations_code and frame.f_lineno==comparison_line:
        target.__code__=genuine;compared.append(True)
    else:
        target.__code__=donor
        if frame.f_code is declarations_code: reread.append(True)
sys.addaudithook(audit)
def switch(*args,**kwargs):
    global armed
    generic.struct.pack=pack
    for index,certificate in enumerate(a._CERTIFICATES):
        if certificate[0] is generic:
            declarations=tuple(item[:2]+(donor,)+item[3:] if item[0]=='require' else item for item in certificate[3])
            a._CERTIFICATES[index]=certificate[:3]+(declarations,)+certificate[4:]
    switched.append(True);armed=True
    # Leave genuine code until a later guard: that guard's legacy reread exposes donor.
    return pack(*args,**kwargs)
def capture(frame,event,arg):
    if event=='exception' and frame.f_code is donor: raised.append(arg[1])
    if (armed and event=='return' and frame.f_code is identity_code
            and frame.f_locals.get('module') is generic and frame.f_locals.get('observe') is True
            and type(arg) is tuple and len(arg)==2):
        observation=(arg[0] if frame.f_locals.get('layouts') is not None else arg)[1]
        admitted.extend(codes[0] for identifier,codes,_ in observation[3][0] if identifier=='require')
        dispatched.extend(code for code,_,_ in observation[3][2] if code is genuine or code is donor)
    return capture
generic.struct.pack=switch;sys.settrace(capture);output=StringIO()
try:
    try:
        with redirect_stdout(output): d.cli(['--verify',json.dumps(dict(state=helper,record=packet),allow_nan=False)])
    except BaseException as error:
        need(len(raised)==1 and error is raised[0],'Actual donor NATIVE_BINDING must escape CLI SAME, never become a report.')
        need(type(error) is generic.Fault and a._fault_fields(error)[0]=='NATIVE_BINDING')
        need(a._invocation_rejection(error) is False)
    else: raise AssertionError('Audited code/CERT donor was admitted as a witness rejection.')
    need(switched==[True] and compared and reread and admitted,'Exercise successful comparison, legacy reread and genuine observation issuance.')
    need(dispatched and all(code is genuine for code in admitted+dispatched),'Definition AND dispatch proof must retain the compared object, never the subsequent donor.')
    need(output.getvalue()=='','A foreign donor failure must publish no CLI report.')
finally:
    armed=False;sys.settrace(None);generic.struct.pack=pack
    target.__code__=genuine;a._CERTIFICATES[:]=certificates
need(d.verify_record(helper,packet)['status']=='verified-helper','Restore actual native positive after the audited donor test.')
`,
compilerOrdering:String.raw`
native=builtins.compile;calls=[]
def transparent(*args,**kwargs): calls.append((args,kwargs));return native(*args,**kwargs)
builtins.compile=transparent
try: need(d.verify_record(state,record)['status']=='verified-helper' and calls,'Legitimate wrapper must run and admit genuine code.')
finally: builtins.compile=native
marker=MemoryError('actual legacy fallback SAME')
def failing(*args,**kwargs): raise marker
builtins.compile=failing
try:
    try: d.verify_record(state,record)
    except BaseException as error: need(error is marker)
    else: raise AssertionError('Legacy fallback failure was bypassed.')
finally: builtins.compile=native
armed=False;events=[];saved=generic.require.__defaults__
def audit(event,args):
    if armed and event=='compile' and args[1]==generic.__file__:
        events.append(True)
        if len(events)==2: generic.require.__defaults__=('changed during native proof compile',)
sys.addaudithook(audit)
def switch(*args,**kwargs):
    global armed
    generic.struct.pack=pack;builtins.compile=transparent;armed=True;return pack(*args,**kwargs)
generic.struct.pack=switch
try:
    try: d.verify_record(state,record)
    except ImportError as error: need(str(error)=='IV66 function/code/defaults/globals differ: require')
    else: raise AssertionError('Native proof callback escaped final live checks.')
    need(len(events)==2,'Exercise fallback compile then independent sealed compile.')
finally:
    armed=False;builtins.compile=native;generic.struct.pack=pack;generic.require.__defaults__=saved
`,
positives:String.raw`
cli_packet(state,record,'verified-helper')
for change in ({'q1':-0.0},{'extra':0}): cli_packet(state,record|change,'verification-failed','INVALID_WITNESS')
for patch,code,reason in (({'q1':True},'NONFINITE','state.q1 must be an actual finite number.'),({'q1':2},'INVALID_INPUT','q1 must be between -1 and 1.')):
    cli_packet(dict(helper='capstoneState',value=dict(c.DEFAULT_IV66)|patch),dict(error=dict(code=code,reason=reason)),'verified-expected-helper-fault',code)
cli_packet(dict(helper='evaluateCapstone',value=dict(c.DEFAULT_IV66)|dict(text='\ud800'),prefix='Actual'),dict(error=dict(code='INVALID_INPUT',reason='Unpaired high surrogate at UTF-16 offset 0.'),trace=dict(outputs={},steps=[])),'verified-expected-helper-fault','INVALID_INPUT')
call=dict(id='proof',label='l',equation='e',explanation='x',inputs={},outputs={})
cli_packet(dict(helper='capstoneTrace',calls=[call,call]),dict(error=dict(code='INVALID_INPUT',reason='Trace IDs must be nonempty and unique.'),trace=dict(outputs={},steps=[call])),'verified-expected-helper-fault','INVALID_INPUT')
bad=call|dict(inputs=dict(x=True))
cli_packet(dict(helper='capstoneTrace',calls=[bad]),dict(error=dict(code='NONFINITE',reason='proof.inputs.x must be an actual finite number.'),trace=dict(outputs={},steps=[])),'verified-expected-helper-fault','NONFINITE')
helper,packet=numerical()
for field in ('id','kind','input','output'):
    changed=deepcopy(packet);leaf=changed['result']['natives'][0]
    value={'id':'foreign','kind':'exp' if leaf['kind']=='sqrt' else 'sqrt','input':leaf['input']+1.0,'output':-1.0}[field]
    leaf[field]=value;cli_packet(helper,changed,'verification-failed')
try: a.require(False,'legacy standalone positive')
except a.Fault as error: need(a.witness_rejection(error) is True and a._invocation_rejection(error) is False)
else: raise AssertionError('Standalone require no longer rejects.')
if __debug__: a.check_invocation_provenance();a.check_native_contract()
else:
    try: a.check_invocation_provenance()
    except RuntimeError as error: need(str(error)=='IV66 explicit checks require assertions; remove -O.')
    else: raise AssertionError('New aggregate check must refuse -O.')
`,
};
for(const [name,body] of Object.entries(counters)){
  it.each([false,true])(`source counterexample/positive ${name} (optimized=%s) — UNRUN`,async optimized=>{
    const result=await launchAsync(['-B',...(optimized?['-O']:[]),'-c',fixture+body,ROOT],undefined,ROOT,600_000);
    expect(result.error).toBeUndefined();expect(result.signal).toBeNull();
    expect(result.status,result.stderr).toBe(0);expect(result.stderr).toBe('');expect(result.stdout).toBe('');
  },650_000);
}
