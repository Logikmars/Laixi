import CompInput from './CompInput';
import CompTitle from './CompTitle';

export default function FolderCreator({ value, onChange }) {
    return (
        <div className='FolderCreator container'>
            <CompTitle title={'Enter folder'} />

            <CompInput
                type={'text'}
                placeholder={'acc1'}
                value={value}
                onChange={onChange}
            />
        </div>
    );
}